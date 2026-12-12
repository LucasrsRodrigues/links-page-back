import { IsString, IsUrl, IsOptional, IsIn } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

const ALLOWED_ICONS = [
  'globe', 'instagram', 'twitter', 'github', 'linkedin', 'mail',
  'camera', 'music', 'video', 'heart', 'star', 'rocket',
  'youtube', 'facebook', 'tiktok', 'twitch', 'discord', 'spotify',
  'apple', 'google', 'phone', 'user', 'briefcase', 'book',
  'coffee', 'gamepad', 'shopping-bag', 'map-pin', 'calendar'
];

const ALLOWED_COLORS = [
  'bg-blue-500',
  'bg-purple-500',
  'bg-pink-500',
  'bg-red-500',
  'bg-orange-500',
  'bg-yellow-500',
  'bg-green-500',
  'bg-teal-500',
  'bg-cyan-500',
  'bg-indigo-500',
  'bg-violet-500',
  'bg-rose-500',
  'bg-emerald-500',
  'bg-lime-500',
  'bg-amber-500',
  'bg-gray-700'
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
    example: 'bg-blue-500',
    enum: ALLOWED_COLORS,
    required: false
  })
  @IsOptional()
  @IsIn(ALLOWED_COLORS)
  color?: string;
}
