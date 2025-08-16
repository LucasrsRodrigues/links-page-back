import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Delete,
  UseGuards,
  HttpCode,
  HttpStatus,
  Param,
} from '@nestjs/common';
import { ProfileService } from './profile.service';
import { CreateProfileDto, UpdateProfileDto } from './dto';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GetUser } from '@/common/decorators/get-user.decorator';

@ApiTags('Profile')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) { }

  @Post()
  @ApiOperation({ summary: 'Create user profile' })
  @ApiResponse({ status: 201, description: 'Profile created successfully' })
  @ApiResponse({ status: 409, description: 'User already has a profile' })
  create(@GetUser('id') userId: string, @Body() createProfileDto: CreateProfileDto) {
    return this.profileService.create(userId, createProfileDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get my profile' })
  @ApiResponse({ status: 200, description: 'Profile retrieved successfully' })
  findMine(@GetUser('id') userId: string) {
    return this.profileService.findByUserId(userId);
  }

  @Patch()
  @ApiOperation({ summary: 'Update my profile' })
  @ApiResponse({ status: 200, description: 'Profile updated successfully' })
  update(@GetUser('id') userId: string, @Body() updateProfileDto: UpdateProfileDto) {
    return this.profileService.update(userId, updateProfileDto);
  }

  @Delete()
  @ApiOperation({ summary: 'Delete my profile' })
  @ApiResponse({ status: 200, description: 'Profile deleted successfully' })
  remove(@GetUser('id') userId: string) {
    return this.profileService.remove(userId);
  }

  @Patch('toggle-public')
  @ApiOperation({ summary: 'Toggle profile public/private' })
  @HttpCode(HttpStatus.OK)
  togglePublic(@GetUser('id') userId: string) {
    return this.profileService.togglePublic(userId);
  }

  @Post('custom-url')
  @ApiOperation({ summary: 'Set custom URL' })
  @ApiResponse({ status: 200, description: 'Custom URL set successfully' })
  @ApiResponse({ status: 409, description: 'URL already in use' })
  setCustomUrl(
    @GetUser('id') userId: string,
    @Body('customUrl') customUrl: string,
  ) {
    return this.profileService.setCustomUrl(userId, customUrl);
  }

  @Get('check-url/:url')
  @ApiOperation({ summary: 'Check if custom URL is available' })
  checkUrl(@Param('url') url: string, @GetUser('id') userId: string) {
    return this.profileService.checkCustomUrl(url, userId);
  }

  @Patch('seo')
  @ApiOperation({ summary: 'Update SEO settings' })
  updateSEO(
    @GetUser('id') userId: string,
    @Body() seoData: { metaTitle?: string; metaDesc?: string; favicon?: string },
  ) {
    return this.profileService.updateSEO(userId, seoData);
  }
}