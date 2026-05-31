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
import { TenantService } from "./tenant.service";
import { CreateTenantDto } from "./dto/create-tenant.dto";
import { UpdateTenantDto } from "./dto/update-tenant.dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("sys/tenant")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("sys/tenant")
export class TenantController {
  constructor(private readonly tenantService: TenantService) {}

  @Post()
  @RequirePermissions("sys:tenant:add")
  @ApiOperation({ summary: "Create a tenant" })
  create(@Body() dto: CreateTenantDto) {
    return this.tenantService.create(dto);
  }

  @Get()
  @RequirePermissions("sys:tenant:list")
  @ApiOperation({ summary: "List tenants with pagination" })
  findAll(
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
    @Query("tenantName") tenantName?: string,
    @Query("status") status?: string,
  ) {
    const p = Number(page) || 1;
    const ps = Number(pageSize) || 10;
    const s = status !== undefined && status !== "" ? Number(status) : undefined;
    return this.tenantService.findAll({ page: p, pageSize: ps, tenantName, status: s });
  }

  @Get(":id")
  @RequirePermissions("sys:tenant:query")
  @ApiOperation({ summary: "Get tenant details" })
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.tenantService.findOne(id);
  }

  @Put(":id")
  @RequirePermissions("sys:tenant:edit")
  @ApiOperation({ summary: "Update tenant information" })
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateTenantDto,
  ) {
    return this.tenantService.update(id, dto);
  }

  @Delete(":id")
  @RequirePermissions("sys:tenant:remove")
  @ApiOperation({ summary: "Delete tenant" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.tenantService.remove(id);
  }
}
