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
import { DictDataService } from "./dict-data.service";
import { CreateDictDataDto } from "./dto/create-dict-data.dto";
import { UpdateDictDataDto } from "./dto/update-dict-data.dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from "@nestjs/swagger";

@ApiTags("sys/dict/data")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("sys/dict/data")
export class DictDataController {
  constructor(private dictDataService: DictDataService) {}

  @Get()
  @RequirePermissions("sys:dict:list")
  @ApiOperation({ summary: "List all dictionary datas" })
  @ApiQuery({ name: "dictTypeId", required: false, type: Number })
  @ApiQuery({ name: "label", required: false, type: String })
  @ApiQuery({ name: "status", required: false, type: Number })
  findAll(
    @Query("dictTypeId") dictTypeId?: string,
    @Query("label") label?: string,
    @Query("status") status?: string,
  ) {
    const dictTypeIdNum =
      dictTypeId !== undefined && dictTypeId !== ""
        ? parseInt(dictTypeId, 10)
        : undefined;
    const statusNum = status !== undefined ? parseInt(status, 10) : undefined;
    return this.dictDataService.findAll(dictTypeIdNum, label, statusNum);
  }

  // 公共接口：根据字典类型获取对应的字典值列表（仅限已登录用户，不要求具体列表权限）
  @Get("type/:type")
  @ApiOperation({ summary: "Get dictionary data list by dictionary type code" })
  findByType(@Param("type") type: string) {
    return this.dictDataService.findByType(type);
  }

  @Get(":id")
  @RequirePermissions("sys:dict:list")
  @ApiOperation({ summary: "Get dictionary data by ID" })
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.dictDataService.findOne(id);
  }

  @Post()
  @RequirePermissions("sys:dict:add")
  @ApiOperation({ summary: "Create dictionary data" })
  create(@Body() dto: CreateDictDataDto) {
    return this.dictDataService.create(dto);
  }

  @Put(":id")
  @RequirePermissions("sys:dict:edit")
  @ApiOperation({ summary: "Update dictionary data" })
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateDictDataDto,
  ) {
    return this.dictDataService.update(id, dto);
  }

  @Delete(":id")
  @RequirePermissions("sys:dict:delete")
  @ApiOperation({ summary: "Delete dictionary data" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.dictDataService.remove(id);
  }
}
