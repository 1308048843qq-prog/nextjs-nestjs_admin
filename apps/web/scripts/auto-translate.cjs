const fs = require('fs')
const path = require('path')

const API_BASE = 'https://api.mapwhale-token.com/v1'
const API_KEY = 'sk-d5cb8f2a8ad722b4a71bed854bb57e2c093d42680821780a6bab214e6fda73c0'
const MODEL = 'gpt-5.3-codex-spark'

const LOCALES_DIR = path.join(__dirname, '../src/i18n/locales')
const SOURCE_FILE = path.join(LOCALES_DIR, 'en.json')
const TARGET_FILE = path.join(LOCALES_DIR, 'zh.json')

// 递归展平对象，获取所有叶子节点路径及对应的值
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

// 递归地在嵌套对象中设置值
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

// 递归从嵌套对象中获取值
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

// 安全地清理扁平键并归位合并到嵌套结构中
function cleanAndMergeFlatKeys(obj) {
  // 我们在原对象上进行分析
  const cleaned = JSON.parse(JSON.stringify(obj))
  
  // 找出所有在最外层含有 '.' 的键，准备合并和删除
  for (const [k, v] of Object.entries(cleaned)) {
    if (k.includes('.')) {
      // 只有当值是非空字符串，且不是和键名自身一样时，才考虑合并
      if (typeof v === 'string' && v.trim() !== '' && v !== k) {
        const nestedVal = getNestedValue(cleaned, k)
        // 如果对应的嵌套位置没有值，则安全归位合并
        if (nestedVal === undefined || nestedVal === '' || nestedVal === k) {
          console.log(`   💡 合并归位扁平键: "${k}" -> "${v}"`)
          setNestedValue(cleaned, k, v)
        }
      }
      // 从最外层删掉这个扁平键
      delete cleaned[k]
    }
  }
  
  // 递归处理子对象中可能存在的带点键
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

// 调用大模型接口批量翻译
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

  // 提取 JSON
  const jsonMatch = content.match(/\{[\s\S]*\}/)
  if (!jsonMatch) {
    throw new Error('No JSON found in API response')
  }

  return JSON.parse(jsonMatch[0])
}

// 对两个 JSON 结构进行深对比和同步，确保 zh.json 拥有与 en.json 完全相同的嵌套结构，并且缺失/为空的键在 zh.json 中设为 ""
function syncNestedStructure(source, target) {
  const flatSource = flattenObject(source)
  const result = JSON.parse(JSON.stringify(target))

  // 对于源里的每一个叶子键路径，如果目标里没有或者为空，就将其设为空字符串 ""
  for (const [keyPath] of Object.entries(flatSource)) {
    const targetVal = getNestedValue(result, keyPath)
    if (targetVal === undefined || targetVal === null) {
      setNestedValue(result, keyPath, '')
    }
  }

  return result
}

async function main() {
  console.log('📂 读取本地语言包文件...')
  const rawSource = JSON.parse(fs.readFileSync(SOURCE_FILE, 'utf8'))
  const rawTarget = JSON.parse(fs.readFileSync(TARGET_FILE, 'utf8'))

  console.log('🧹 运行扁平键的安全归位与清理...')
  const source = cleanAndMergeFlatKeys(rawSource)
  const targetCleaned = cleanAndMergeFlatKeys(rawTarget)

  console.log('🔄 正在同步嵌套结构并寻找未汉化项...')
  // 同步结构，使得 target (中文) 的结构完全向 source (英文) 对齐
  const target = syncNestedStructure(source, targetCleaned)

  // 获取此时目标（中文）中所有值为空的扁平路径
  const flatTarget = flattenObject(target)
  const flatSource = flattenObject(source)

  const emptyKeys = Object.keys(flatTarget).filter(
    (keyPath) => flatTarget[keyPath] === '' || flatTarget[keyPath] === undefined
  )

  // 回写一次清理后的文件，保证即使不翻译，结构也已经变干净
  fs.writeFileSync(SOURCE_FILE, JSON.stringify(source, null, 2) + '\n', 'utf8')
  fs.writeFileSync(TARGET_FILE, JSON.stringify(target, null, 2) + '\n', 'utf8')
  console.log(`📝 已清理并写回文件。en.json 和 zh.json 的嵌套结构已完全对齐。`)

  if (emptyKeys.length === 0) {
    console.log('✅ 没有发现需要翻译的空翻译项。所有键均已汉化！')
    return
  }

  console.log(`📝 发现共 ${emptyKeys.length} 个待翻译项:`)
  emptyKeys.forEach((k) => console.log(`   - ${k}: "${flatSource[k]}"`))

  // 批量进行大模型翻译
  const BATCH_SIZE = 15
  let translatedCount = 0

  for (let i = 0; i < emptyKeys.length; i += BATCH_SIZE) {
    const batch = emptyKeys.slice(i, i + BATCH_SIZE)
    const textsToTranslate = {}

    for (const keyPath of batch) {
      let enVal = flatSource[keyPath]
      if (!enVal || enVal.trim() === "") {
        // 当源文案为空时，智能地将英文点路径的最后一段转为可读英文单词作为翻译源
        const parts = keyPath.split(".")
        const lastPart = parts[parts.length - 1]
        enVal = lastPart
          .replace(/([A-Z])/g, " $1") // 大小驼峰加空格
          .replace(/_/g, " ")         // 下划线转空格
          .replace(/-/g, " ")         // 中划线转空格
          .trim()
          .toLowerCase()
      }
      if (enVal && typeof enVal === "string") {
        textsToTranslate[keyPath] = enVal
      }
    }

    if (Object.keys(textsToTranslate).length === 0) continue

    console.log(
      `\n🔄 正在翻译第 ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(
        emptyKeys.length / BATCH_SIZE
      )} 批词条...`
    )

    try {
      const translations = await translateBatch(textsToTranslate)

      for (const [keyPath, translatedText] of Object.entries(translations)) {
        if (keyPath in textsToTranslate && typeof translatedText === 'string' && translatedText.trim() !== '') {
          setNestedValue(target, keyPath, translatedText)
          translatedCount++
          console.log(`   ✅ [${keyPath}]: "${translatedText}"`)
        }
      }
    } catch (err) {
      console.error(`   ❌ 这一批翻译失败: ${err.message}`)
    }

    // 每一批翻译完都写回一次，防止中途报错导致进度丢失
    fs.writeFileSync(TARGET_FILE, JSON.stringify(target, null, 2) + '\n', 'utf8')
  }

  console.log(`\n🎉 同步与翻译全部完成！共成功翻译了 ${translatedCount}/${emptyKeys.length} 个词条。`)
  console.log(`📄 已保存目标文件: ${TARGET_FILE}`)
}

main().catch(console.error)
