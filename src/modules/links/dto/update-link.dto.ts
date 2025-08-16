import { PartialType } from '@nestjs/swagger';
import { CreateLinkDto } from './create-link.dto';
import { IsOptional, IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateLinkDto extends PartialType(CreateLinkDto) {
  @ApiProperty({ example: true, required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}