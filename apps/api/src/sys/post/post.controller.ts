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
import { PostService } from "./post.service";
import { CreatePostDto } from "./dto/create-post.dto";
import { UpdatePostDto } from "./dto/update-post.dto";
import { QueryPostDto } from "./dto/query-post.dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("sys/post")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("sys/post")
export class PostController {
  constructor(private postService: PostService) {}

  @Get()
  @RequirePermissions("sys:post:list")
  @ApiOperation({ summary: "分页查询岗位列表" })
  findAll(@Query() query: QueryPostDto) {
    return this.postService.findAll(query);
  }

  @Get("tree")
  @RequirePermissions("sys:post:list")
  @ApiOperation({ summary: "查询岗位树形结构" })
  findTree() {
    return this.postService.findTree();
  }

  @Get(":id")
  @RequirePermissions("sys:post:list")
  @ApiOperation({ summary: "获取岗位详情" })
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.postService.findOne(id);
  }

  @Post()
  @RequirePermissions("sys:post:add")
  @ApiOperation({ summary: "创建岗位" })
  create(@Body() dto: CreatePostDto) {
    return this.postService.create(dto);
  }

  @Put(":id")
  @RequirePermissions("sys:post:edit")
  @ApiOperation({ summary: "更新岗位" })
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdatePostDto,
  ) {
    return this.postService.update(id, dto);
  }

  @Delete(":id")
  @RequirePermissions("sys:post:delete")
  @ApiOperation({ summary: "删除岗位" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.postService.remove(id);
  }

  @Post(":id/move")
  @RequirePermissions("sys:post:edit")
  @ApiOperation({ summary: "移动岗位层级关系" })
  move(
    @Param("id", ParseIntPipe) id: number,
    @Body("parentId") parentId: number | null,
  ) {
    return this.postService.move(id, parentId);
  }
}
