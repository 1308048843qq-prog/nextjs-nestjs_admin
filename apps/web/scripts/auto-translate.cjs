const fs = require('fs')
const path = require('path')

const API_BASE = 'https://api.mapwhale-token.com/v1'
const API_KEY = 'sk-d5cb8f2a8ad722b4a71bed854bb57e2c093d42680821780a6bab214e6fda73c0'
const MODEL = 'gpt-5.3-codex-spark'

const LOCALES_DIR = path.join(__dirname, '../src/i18n/locales')
const SOURCE_FILE = path.join(LOCALES_DIR, 'en.json')
const TARGET_FILE = path.join(LOCALES_DIR, 'zh.json')

function flattenObject(obj, prefix = '') {
  const entries = {}
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(entries, flattenObject(value, fullKey))
    } else {
      entries[fullKey] = value
    }
  }
  return entries
}

function setNestedValue(obj, keyPath, value) {
  const keys = keyPath.split('.')
  let current = obj
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i]
    if (!(k in current) || typeof current[k] !== 'object' || current[k] === null) {
      current[k] = {}
    }
    current = current[k]
  }
  current[keys[keys.length - 1]] = value
}

function getNestedValue(obj, keyPath) {
  const keys = keyPath.split('.')
  let current = obj
  for (const k of keys) {
    if (current && typeof current === 'object' && k in current) {
      current = current[k]
    } else {
      return undefined
    }
  }
  return current
}

function deleteNestedKey(obj, keyPath) {
  const keys = keyPath.split('.')
  let current = obj
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i]
    if (!(k in current) || typeof current[k] !== 'object') return
    current = current[k]
  }
  delete current[keys[keys.length - 1]]
}

function cleanAndMergeFlatKeys(obj) {
  const cleaned = JSON.parse(JSON.stringify(obj))

  for (const [k, v] of Object.entries(cleaned)) {
    if (k.includes('.')) {
      if (typeof v === 'string' && v.trim() !== '' && v !== k) {
        const nestedVal = getNestedValue(cleaned, k)
        if (nestedVal === undefined || nestedVal === '' || nestedVal === k) {
          console.log(`   合并归位扁平键: "${k}" -> "${v}"`)
          setNestedValue(cleaned, k, v)
        }
      }
      delete cleaned[k]
    }
  }

  const recursiveClean = (node) => {
    for (const [_k, v] of Object.entries(node)) {
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        recursiveClean(v)
      }
    }
  }
  recursiveClean(cleaned)

  return cleaned
}

function syncNestedStructure(source, target) {
  const flatSource = flattenObject(source)
  const result = JSON.parse(JSON.stringify(target))

  for (const [keyPath] of Object.entries(flatSource)) {
    const targetVal = getNestedValue(result, keyPath)
    if (targetVal === undefined || targetVal === null) {
      setNestedValue(result, keyPath, '')
    }
  }

  const flatTarget = flattenObject(result)
  for (const keyPath of Object.keys(flatTarget)) {
    if (!(keyPath in flatSource)) {
      deleteNestedKey(result, keyPath)
    }
  }

  return result
}

async function translateBatch(texts, fromLang = 'English', toLang = 'Chinese') {
  const prompt = `You are a professional software translator. Translate the following UI strings from ${fromLang} to ${toLang}.
Return a JSON object where keys are EXACTLY the original keys, and values are the high-quality professional translations in ${toLang}. Keep parameters like {{count}} or {{value}} unchanged.
Only return the JSON object, no explanation, no markdown wrap.

Input:
${JSON.stringify(texts, null, 2)}`

  const res = await fetch(`${API_BASE}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.2,
    }),
  })

  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${await res.text()}`)
  }

  const data = await res.json()
  const content = data.choices[0].message.content

  const jsonMatch = content.match(/\{[\s\S]*\}/)
  if (!jsonMatch) {
    throw new Error('No JSON found in API response')
  }

  return JSON.parse(jsonMatch[0])
}

function removeEmptyKeysFromEn(source, target) {
  const flatSource = flattenObject(source)
  const flatTarget = flattenObject(target)
  const cleanedSource = JSON.parse(JSON.stringify(source))
  let removedCount = 0

  for (const [keyPath, val] of Object.entries(flatSource)) {
    if (val === '' || val === undefined || val === null) {
      if (flatTarget[keyPath] && flatTarget[keyPath].trim() !== '') {
        deleteNestedKey(cleanedSource, keyPath)
        removedCount++
      } else {
        deleteNestedKey(cleanedSource, keyPath)
        removedCount++
      }
    }
  }

  const cleanupEmptyObjects = (obj) => {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return
    for (const k of Object.keys(obj)) {
      const v = obj[k]
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        cleanupEmptyObjects(v)
        if (Object.keys(v).length === 0) delete obj[k]
      } else if (v === '' || v === undefined || v === null) {
        delete obj[k]
      }
    }
  }
  cleanupEmptyObjects(cleanedSource)

  return { cleanedSource, removedCount }
}

async function backTranslateEmptyEn(source, target) {
  const flatSource = flattenObject(source)
  const flatTarget = flattenObject(target)

  const enEmptyKeys = Object.keys(flatTarget).filter((keyPath) => {
    const enVal = flatSource[keyPath]
    const zhVal = flatTarget[keyPath]
    const enMissing = enVal === undefined || enVal === null || (typeof enVal === 'string' && enVal.trim() === '')
    const zhFilled = typeof zhVal === 'string' && zhVal.trim() !== ''
    return enMissing && zhFilled
  })

  if (enEmptyKeys.length === 0) {
    console.log('\n反向翻译检查：en.json 已无空值键需要从中文回填。')
    return { translatedCount: 0, remainingEmpty: 0 }
  }

  console.log(`\n反向翻译阶段：发现 ${enEmptyKeys.length} 个 en 空值键，开始调用大模型从中文回填英文...`)

  const BATCH_SIZE = 15
  let translatedCount = 0
  let failedCount = 0

  for (let i = 0; i < enEmptyKeys.length; i += BATCH_SIZE) {
    const batch = enEmptyKeys.slice(i, i + BATCH_SIZE)
    const textsToTranslate = {}
    for (const keyPath of batch) {
      const zhVal = flatTarget[keyPath]
      if (zhVal && typeof zhVal === 'string' && zhVal.trim() !== '') {
        textsToTranslate[keyPath] = zhVal
      }
    }
    if (Object.keys(textsToTranslate).length === 0) continue

    console.log(
      `   正在反向翻译第 ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(enEmptyKeys.length / BATCH_SIZE)} 批...`
    )

    try {
      const translations = await translateBatch(textsToTranslate, 'Chinese', 'English')
      for (const [keyPath, enText] of Object.entries(translations)) {
        if (
          keyPath in textsToTranslate &&
          typeof enText === 'string' &&
          enText.trim() !== '' &&
          enText !== textsToTranslate[keyPath]
        ) {
          setNestedValue(source, keyPath, enText)
          translatedCount++
          console.log(`      [${keyPath}]: "${enText}"`)
        } else {
          failedCount++
        }
      }
    } catch (err) {
      failedCount += Object.keys(textsToTranslate).length
      console.error(`      这一批反向翻译失败: ${err.message}`)
    }
  }

  fs.writeFileSync(SOURCE_FILE, JSON.stringify(source, null, 2) + '\n', 'utf8')
  console.log(`反向翻译完成：成功回填 ${translatedCount} 个英文键，失败 ${failedCount} 个。`)

  const updatedFlat = flattenObject(source)
  const remainingEmpty = Object.keys(updatedFlat).filter((keyPath) => {
    const v = updatedFlat[keyPath]
    return v === '' || v === undefined || v === null
  }).length

  return { translatedCount, remainingEmpty }
}

async function main() {
  console.log('读取本地语言包文件...')
  const rawSource = JSON.parse(fs.readFileSync(SOURCE_FILE, 'utf8'))
  const rawTarget = JSON.parse(fs.readFileSync(TARGET_FILE, 'utf8'))

  console.log('运行扁平键的安全归位与清理...')
  const source = cleanAndMergeFlatKeys(rawSource)
  const targetCleaned = cleanAndMergeFlatKeys(rawTarget)

  console.log('同步嵌套结构并寻找未汉化项...')
  const target = syncNestedStructure(source, targetCleaned)

  console.log('\n运行反向翻译（zh -> en），为空的英文键从中文回填...')
  await backTranslateEmptyEn(source, target)

  const flatTarget = flattenObject(target)
  const flatSource = flattenObject(source)

  const emptyKeys = Object.keys(flatTarget).filter(
    (keyPath) => flatTarget[keyPath] === '' || flatTarget[keyPath] === undefined
  )

  fs.writeFileSync(SOURCE_FILE, JSON.stringify(source, null, 2) + '\n', 'utf8')
  fs.writeFileSync(TARGET_FILE, JSON.stringify(target, null, 2) + '\n', 'utf8')
  console.log(`已清理并写回文件。en.json 和 zh.json 的嵌套结构已完全对齐。`)

  if (emptyKeys.length === 0) {
    console.log('没有发现需要翻译的空翻译项。所有键均已汉化！')
  } else {
    console.log(`发现共 ${emptyKeys.length} 个待翻译项:`)
    emptyKeys.forEach((k) => console.log(`   - ${k}: "${flatSource[k]}"`))

    const BATCH_SIZE = 15
    let translatedCount = 0

    for (let i = 0; i < emptyKeys.length; i += BATCH_SIZE) {
      const batch = emptyKeys.slice(i, i + BATCH_SIZE)
      const textsToTranslate = {}

      for (const keyPath of batch) {
        let enVal = flatSource[keyPath]
        if (!enVal || enVal.trim() === "") {
          const parts = keyPath.split(".")
          const lastPart = parts[parts.length - 1]
          enVal = lastPart
            .replace(/([A-Z])/g, " $1")
            .replace(/_/g, " ")
            .replace(/-/g, " ")
            .trim()
            .toLowerCase()
        }
        if (enVal && typeof enVal === "string") {
          textsToTranslate[keyPath] = enVal
        }
      }

      if (Object.keys(textsToTranslate).length === 0) continue

      console.log(
        `\n正在翻译第 ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(
          emptyKeys.length / BATCH_SIZE
        )} 批词条...`
      )

      try {
        const translations = await translateBatch(textsToTranslate)

        for (const [keyPath, translatedText] of Object.entries(translations)) {
          if (keyPath in textsToTranslate && typeof translatedText === 'string' && translatedText.trim() !== '') {
            setNestedValue(target, keyPath, translatedText)
            translatedCount++
            console.log(`   [${keyPath}]: "${translatedText}"`)
          }
        }
      } catch (err) {
        console.error(`   这一批翻译失败: ${err.message}`)
      }

      fs.writeFileSync(TARGET_FILE, JSON.stringify(target, null, 2) + '\n', 'utf8')
    }

    console.log(`\n同步与翻译全部完成！共成功翻译了 ${translatedCount}/${emptyKeys.length} 个词条。`)
  }

  console.log('\n清理 en.json 中空值键...')
  const finalSource = JSON.parse(fs.readFileSync(SOURCE_FILE, 'utf8'))
  const finalTarget = JSON.parse(fs.readFileSync(TARGET_FILE, 'utf8'))
  const { cleanedSource, removedCount } = removeEmptyKeysFromEn(finalSource, finalTarget)

  if (removedCount > 0) {
    fs.writeFileSync(SOURCE_FILE, JSON.stringify(cleanedSource, null, 2) + '\n', 'utf8')
    console.log(`已从 en.json 中移除 ${removedCount} 个空值键（i18next 将回退到 zh.json）。`)
  } else {
    console.log('en.json 无需清理空值键。')
  }

  console.log('\n清理顶层平铺键（所有 Key 必须为嵌套点路径）...')
  const cleanSource = JSON.parse(fs.readFileSync(SOURCE_FILE, 'utf8'))
  const cleanTarget = JSON.parse(fs.readFileSync(TARGET_FILE, 'utf8'))
  const sourceFlatKeys = Object.keys(cleanSource).filter(k => typeof cleanSource[k] !== 'object')
  const targetFlatKeys = Object.keys(cleanTarget).filter(k => typeof cleanTarget[k] !== 'object')
  let flatRemoved = 0
  sourceFlatKeys.forEach(k => { delete cleanSource[k]; flatRemoved++ })
  targetFlatKeys.forEach(k => { delete cleanTarget[k]; flatRemoved++ })
  if (flatRemoved > 0) {
    fs.writeFileSync(SOURCE_FILE, JSON.stringify(cleanSource, null, 2) + '\n', 'utf8')
    fs.writeFileSync(TARGET_FILE, JSON.stringify(cleanTarget, null, 2) + '\n', 'utf8')
    console.log(`已清理 ${flatRemoved} 个顶层平铺键。`)
  } else {
    console.log('无顶层平铺键需要清理。')
  }

  console.log(`\n已保存目标文件: ${TARGET_FILE}`)
  console.log(`已保存源文件: ${SOURCE_FILE}`)
}

main().catch(console.error)
