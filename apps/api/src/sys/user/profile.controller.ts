import { Controller, Put, Body, UseGuards } from "@nestjs/common";
import { ProfileService } from "./profile.service";
import { UpdateProfileDto } from "./dto/update-profile.dto";
import { ChangePasswordDto } from "./dto/change-password.dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("sys/user/profile")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("sys/user/profile")
export class ProfileController {
  constructor(private profileService: ProfileService) {}

  @Put()
  @ApiOperation({ summary: "Update current user profile" })
  updateProfile(
    @CurrentUser("id") userId: number,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.profileService.updateProfile(userId, dto);
  }

  @Put("password")
  @ApiOperation({ summary: "Change current user password" })
  changePassword(
    @CurrentUser("id") userId: number,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.profileService.changePassword(userId, dto);
  }
}
