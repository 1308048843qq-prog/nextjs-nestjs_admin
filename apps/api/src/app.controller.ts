import { Controller, Get } from "@nestjs/common";
import { ApiTags, ApiOperation } from "@nestjs/swagger";
import { SystemConfigService } from "./sys/config/system-config.service";

@ApiTags("global")
@Controller()
export class AppController {
  constructor(private readonly systemConfig: SystemConfigService) {}

  @Get("status")
  @ApiOperation({ summary: "Get system status configurations" })
  async getStatus() {
    const system = await this.systemConfig.getSystem();
    return {
      system_name: system.siteName || "alanbulan-admin",
      logo: system.logo || "",
      footer_html: system.footerHtml || "",
      announcements_enabled: Boolean(system.notice),
      announcements: system.notice ? [system.notice] : [],
    };
  }

  @Get("notice")
  @ApiOperation({ summary: "Get system announcements notice" })
  async getNotice() {
    const system = await this.systemConfig.getSystem();
    return system.notice || "";
  }
}
