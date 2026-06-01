import { IsString, IsInt, IsOptional, IsIn, IsArray } from "class-validator";

export class CreateNoticeDto {
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsInt()
  @IsIn([1, 2])
  noticeType?: number = 1; // 1通知 2公告

  @IsOptional()
  @IsArray()
  channels?: string[]; // 推送渠道 ["station","email","sms"]

  @IsOptional()
  @IsInt()
  @IsIn([1, 2, 3])
  targetType?: number = 3; // 1指定用户 2按部门 3全部

  @IsOptional()
  @IsArray()
  targetIds?: any[]; // Array of IDs (e.g. user IDs or department IDs)

  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  status?: number = 0; // 0草稿 1发布
}
