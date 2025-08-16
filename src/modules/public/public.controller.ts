import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Req,
  NotFoundException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { PublicService } from './public.service';
import { ProfileService } from '../profile/profile.service';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { Request } from 'express';

@ApiTags('Public')
@Controller('public')
export class PublicController {
  constructor(
    private readonly publicService: PublicService,
    private readonly profileService: ProfileService,
  ) { }

  @Get('profile/:username')
  @ApiOperation({ summary: 'Get public profile by username' })
  async getPublicProfile(@Param('username') username: string) {
    return this.profileService.findByUsername(username);
  }

  @Get('url/:customUrl')
  @ApiOperation({ summary: 'Get public profile by custom URL' })
  async getProfileByCustomUrl(@Param('customUrl') customUrl: string) {
    return this.profileService.findByCustomUrl(customUrl);
  }

  @Post('link/:linkId/click')
  @ApiOperation({ summary: 'Track link click and redirect' })
  @HttpCode(HttpStatus.OK)
  async trackLinkClick(
    @Param('linkId') linkId: string,
    @Req() request: Request,
  ) {
    return this.publicService.trackLinkClick(linkId, request);
  }

  @Get('search')
  @ApiOperation({ summary: 'Search public profiles' })
  @ApiQuery({ name: 'q', description: 'Search query' })
  @ApiQuery({ name: 'limit', required: false, description: 'Results limit' })
  async searchProfiles(
    @Query('q') query: string,
    @Query('limit') limit?: number,
  ) {
    return this.publicService.searchProfiles(query, limit);
  }

  @Get('trending')
  @ApiOperation({ summary: 'Get trending profiles' })
  @ApiQuery({ name: 'limit', required: false, description: 'Results limit' })
  async getTrendingProfiles(@Query('limit') limit?: number) {
    return this.publicService.getTrendingProfiles(limit);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get public platform stats' })
  async getPlatformStats() {
    return this.publicService.getPlatformStats();
  }
}