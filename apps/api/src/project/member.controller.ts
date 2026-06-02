import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
} from "@nestjs/common";
import { ProjectMemberService } from "./member.service";
import { CreateProjectMemberDto, UpdateProjectMemberDto } from "./dto/member.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RequirePermissions } from "../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("project/member")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("project/member")
export class ProjectMemberController {
  constructor(private readonly memberService: ProjectMemberService) {}

  @Get()
  @RequirePermissions("project:member:list")
  @ApiOperation({ summary: "查询项目成员列表" })
  list(@Query("projectId", ParseIntPipe) projectId: number) {
    return this.memberService.listByProject(projectId);
  }

  @Post()
  @RequirePermissions("project:member:add")
  @ApiOperation({ summary: "添加项目成员" })
  create(@Body() dto: CreateProjectMemberDto) {
    return this.memberService.create(dto);
  }

  @Put(":id")
  @RequirePermissions("project:member:edit")
  @ApiOperation({ summary: "修改成员项目角色" })
  update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateProjectMemberDto) {
    return this.memberService.update(id, dto);
  }

  @Put("owner/:projectId/:userId")
  @RequirePermissions("project:member:edit")
  @ApiOperation({ summary: "设置项目负责人" })
  setOwner(
    @Param("projectId", ParseIntPipe) projectId: number,
    @Param("userId", ParseIntPipe) userId: number,
  ) {
    return this.memberService.setOwner(projectId, userId);
  }

  @Delete(":id")
  @RequirePermissions("project:member:remove")
  @ApiOperation({ summary: "移除项目成员" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.memberService.remove(id);
  }
}
