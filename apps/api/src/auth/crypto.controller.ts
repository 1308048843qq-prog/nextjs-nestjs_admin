import { Controller, Get, Post, Body, UseGuards } from "@nestjs/common";
import { CryptoService } from "./crypto.service";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RequirePermissions } from "../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { IsString, IsNotEmpty } from "class-validator";
import { NoEncryptResponse } from "../common/decorators/encrypt.decorator";

class DecryptDto {
  @IsString()
  @IsNotEmpty()
  data: string;
}

class ExchangeKeyDto {
  @IsString()
  @IsNotEmpty()
  clientPublicKey: string;
}

@ApiTags("crypto")
@NoEncryptResponse()
@Controller("crypto")
export class CryptoController {
  constructor(private readonly cryptoService: CryptoService) {}

  @Get("config")
  @ApiOperation({ summary: "Get crypto config" })
  async getConfig() {
    return {
      enabled: await this.cryptoService.isEnabled(),
      publicKey: await this.cryptoService.getPublicKey(),
    };
  }

  @Post("exchange-key")
  @ApiOperation({
    summary:
      "Exchange AES key: client sends RSA public key, server returns AES key RSA-encrypted with client public key",
  })
  async exchangeKey(@Body() dto: ExchangeKeyDto) {
    const encryptedAesKey = await this.cryptoService.encryptAesKeyForClient(
      dto.clientPublicKey,
    );
    return { encryptedAesKey };
  }

  @Get("publicKey")
  @ApiOperation({ summary: "Get RSA public key" })
  async getPublicKey() {
    return this.cryptoService.getPublicKey();
  }

  @Post("decrypt")
  @ApiOperation({ summary: "Decrypt encrypted payload" })
  async decrypt(@Body() dto: DecryptDto) {
    return this.cryptoService.decrypt(dto.data);
  }

  @Post("refresh")
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions("sys:security:genkey")
  @ApiBearerAuth()
  @ApiOperation({ summary: "重新生成并持久化 RSA 密钥对" })
  async refresh() {
    return this.cryptoService.regenerateAndPersist();
  }
}
