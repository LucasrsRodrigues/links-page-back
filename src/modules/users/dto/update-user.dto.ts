import { PartialType } from '@nestjs/swagger';
import { CreateUserDto } from './create-user.dto';
import { IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateUserDto extends PartialType(CreateUserDto) {
  @ApiProperty({ example: 'João Silva Atualizado', required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: 'Nova bio', required: false })
  @IsOptional()
  @IsString()
  bio?: string;

  @ApiProperty({ example: 'https://new-avatar.url', required: false })
  @IsOptional()
  @IsString()
  avatar?: string;

  @ApiProperty({ example: 'dark', required: false })
  @IsOptional()
  @IsString()
  theme?: string;
}