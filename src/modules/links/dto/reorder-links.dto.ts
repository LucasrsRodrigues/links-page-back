import { IsArray, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ReorderLinksDto {
  @ApiProperty({
    example: ['link1-id', 'link2-id', 'link3-id'],
    description: 'Array com IDs dos links na nova ordem'
  })
  @IsArray()
  @IsString({ each: true })
  linkIds: string[];
}