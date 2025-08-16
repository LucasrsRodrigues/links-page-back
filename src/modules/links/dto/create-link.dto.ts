import { IsString, IsUrl, IsOptional, IsIn } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

const ALLOWED_ICONS = [
  'globe', 'instagram', 'twitter', 'github', 'linkedin', 'mail',
  'camera', 'music', 'video', 'heart', 'star', 'zap'
];

const ALLOWED_COLORS = [
  'from-blue-500 to-purple-500',
  'from-purple-500 to-pink-500',
  'from-pink-500 to-orange-500',
  'from-orange-500 to-yellow-500',
  'from-green-500 to-teal-500',
  'from-teal-500 to-cyan-500',
  'from-cyan-500 to-blue-500',
  'from-gray-700 to-gray-900',
  'from-red-500 to-pink-500',
  'from-indigo-500 to-purple-500'
];

export class CreateLinkDto {
  @ApiProperty({ example: 'Meu Portfolio' })
  @IsString()
  title: string;

  @ApiProperty({ example: 'https://meuportfolio.com' })
  @IsUrl({}, { message: 'URL deve ter um formato válido' })
  url: string;

  @ApiProperty({ example: 'Veja meus projetos', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    example: 'globe',
    enum: ALLOWED_ICONS,
    required: false
  })
  @IsOptional()
  @IsIn(ALLOWED_ICONS)
  icon?: string;

  @ApiProperty({
    example: 'from-blue-500 to-purple-500',
    enum: ALLOWED_COLORS,
    required: false
  })
  @IsOptional()
  @IsIn(ALLOWED_COLORS)
  color?: string;
}
