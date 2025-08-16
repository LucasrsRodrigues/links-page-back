import { ApiProperty } from '@nestjs/swagger';

export class Profile {
  @ApiProperty()
  id: string;

  @ApiProperty()
  userId: string;

  @ApiProperty({ required: false })
  title?: string;

  @ApiProperty({ required: false })
  description?: string;

  @ApiProperty({ required: false })
  customUrl?: string;

  @ApiProperty({ required: false })
  metaTitle?: string;

  @ApiProperty({ required: false })
  metaDesc?: string;

  @ApiProperty({ required: false })
  favicon?: string;

  @ApiProperty({ default: true })
  isPublic: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}