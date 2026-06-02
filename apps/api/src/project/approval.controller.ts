import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
} from "@nestjs/common";
import { ProjectApprovalService } from "./approval.service";
import { DecideApprovalDto, QueryApprovalDto } from "./dto/approval.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RequirePermissions } from "../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("project/approval")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("project/approval")
export class ProjectApprovalController {
  constructor(private readonly service: ProjectApprovalService) {}

  @Get()
  @RequirePermissions("project:approval:list")
  @ApiOperation({ summary: "审批分页列表（支持 scope=mine 我的待办）" })
  findAll(@Query() query: QueryApprovalDto) {
    return this.service.list(query);
  }

  @Post(":id/decide")
  @RequirePermissions("project:approval:decide")
  @ApiOperation({ summary: "审批决策：通过 / 驳回" })
  decide(@Param("id", ParseIntPipe) id: number, @Body() dto: DecideApprovalDto) {
    return this.service.decide(id, dto);
  }
}
