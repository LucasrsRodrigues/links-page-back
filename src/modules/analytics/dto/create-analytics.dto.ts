import { IsString, IsOptional, IsIn } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateAnalyticsDto {
  @ApiProperty({ example: 'user-id' })
  @IsString()
  userId: string;

  @ApiProperty({ example: 'link-id', required: false })
  @IsOptional()
  @IsString()
  linkId?: string;

  @ApiProperty({ example: 'click', enum: ['click', 'view', 'share'] })
  @IsIn(['click', 'view', 'share'])
  event: 'click' | 'view' | 'share';

  @ApiProperty({ example: '192.168.1.1', required: false })
  @IsOptional()
  @IsString()
  ip?: string;

  @ApiProperty({ example: 'Mozilla/5.0...', required: false })
  @IsOptional()
  @IsString()
  userAgent?: string;

  @ApiProperty({ example: 'BR', required: false })
  @IsOptional()
  @IsString()
  country?: string;

  @ApiProperty({ example: 'São Paulo', required: false })
  @IsOptional()
  @IsString()
  city?: string;
}
