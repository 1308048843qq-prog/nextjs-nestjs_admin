"use client"

import { useTranslation } from "react-i18next"
import { Card, CardContent } from "@/components/ui/card"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel"
import { useSystemConfig } from "@/hooks/use-system-config"
import { Rocket, Code, Globe, Container } from "lucide-react"

const BANNERS = [
  {
    icon: Rocket,
    titleKey: "dashboard.banner.marsAdmin",
    descKey: "dashboard.banner.marsAdminDesc",
    gradient: "from-blue-600/90 to-violet-600/90",
  },
  {
    icon: Code,
    titleKey: "dashboard.banner.techStack",
    descKey: "dashboard.banner.techStackDesc",
    gradient: "from-emerald-600/90 to-cyan-600/90",
  },
  {
    icon: Globe,
    titleKey: "dashboard.banner.openSource",
    descKey: "dashboard.banner.openSourceDesc",
    gradient: "from-amber-600/90 to-orange-600/90",
  },
  {
    icon: Container,
    titleKey: "dashboard.banner.docker",
    descKey: "dashboard.banner.dockerDesc",
    gradient: "from-pink-600/90 to-rose-600/90",
  },
]

/**
 * 轮播横幅（半宽紧凑）：4 张推广卡片。
 */
export function HeroCarousel() {
  const { t } = useTranslation()
  const { systemName, siteDescription } = useSystemConfig()

  return (
    <Carousel
      opts={{ loop: true }}
      className="w-full"
    >
      <CarouselContent>
        {BANNERS.map((banner, idx) => {
          const Icon = banner.icon
          const title = idx === 0 ? (systemName || t(banner.titleKey)) : t(banner.titleKey)
          const desc = idx === 0 ? (siteDescription || t(banner.descKey)) : t(banner.descKey)

          return (
            <CarouselItem key={idx}>
              <Card className={`bg-gradient-to-r ${banner.gradient} border-0 text-white overflow-hidden`}>
                <CardContent className="flex items-center gap-4 py-5 px-5">
                  <Icon className="h-12 w-12 shrink-0 opacity-80" />
                  <div className="min-w-0">
                    <h3 className="text-base font-bold mb-0.5 truncate">{title}</h3>
                    <p className="text-xs opacity-90 line-clamp-2">{desc}</p>
                  </div>
                </CardContent>
              </Card>
            </CarouselItem>
          )
        })}
      </CarouselContent>
      <CarouselPrevious className="left-1" />
      <CarouselNext className="right-1" />
    </Carousel>
  )
}
