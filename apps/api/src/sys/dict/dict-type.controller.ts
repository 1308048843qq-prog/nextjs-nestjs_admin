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
import { DictTypeService } from "./dict-type.service";
import { CreateDictTypeDto } from "./dto/create-dict-type.dto";
import { UpdateDictTypeDto } from "./dto/update-dict-type.dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from "@nestjs/swagger";

@ApiTags("sys/dict/type")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("sys/dict/type")
export class DictTypeController {
  constructor(private dictTypeService: DictTypeService) {}

  @Get()
  @RequirePermissions("sys:dict:list")
  @ApiOperation({ summary: "List all dictionary types" })
  @ApiQuery({ name: "name", required: false, type: String })
  @ApiQuery({ name: "type", required: false, type: String })
  @ApiQuery({ name: "status", required: false, type: Number })
  findAll(
    @Query("name") name?: string,
    @Query("type") type?: string,
    @Query("status") status?: string,
  ) {
    const statusNum = status !== undefined ? parseInt(status, 10) : undefined;
    return this.dictTypeService.findAll(name, type, statusNum);
  }

  @Get(":id")
  @RequirePermissions("sys:dict:list")
  @ApiOperation({ summary: "Get dictionary type by ID" })
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.dictTypeService.findOne(id);
  }

  @Post()
  @RequirePermissions("sys:dict:add")
  @ApiOperation({ summary: "Create dictionary type" })
  create(@Body() dto: CreateDictTypeDto) {
    return this.dictTypeService.create(dto);
  }

  @Put(":id")
  @RequirePermissions("sys:dict:edit")
  @ApiOperation({ summary: "Update dictionary type" })
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateDictTypeDto,
  ) {
    return this.dictTypeService.update(id, dto);
  }

  @Delete(":id")
  @RequirePermissions("sys:dict:delete")
  @ApiOperation({ summary: "Delete dictionary type" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.dictTypeService.remove(id);
  }
}
