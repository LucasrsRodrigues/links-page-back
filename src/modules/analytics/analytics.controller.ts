import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { CreateAnalyticsDto, UpdateAnalyticsDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) { }

  @Post()
  @ApiResponse({ status: 201, description: 'Analytics criado com sucesso' })
  create(@Body() createAnalyticsDto: CreateAnalyticsDto) {
    return this.analyticsService.create(createAnalyticsDto);
  }

  @Get()
  @ApiResponse({ status: 200, description: 'Lista de analytics' })
  findAll() {
    return this.analyticsService.findAll();
  }

  @Get('user')
  @ApiResponse({ status: 200, description: 'Analytics do usuário logado' })
  getUserAnalytics(@Request() req) {
    return this.analyticsService.getUserAnalytics(req.user.id);
  }

  @Get(':id')
  @ApiResponse({ status: 200, description: 'Detalhes do analytics' })
  findOne(@Param('id') id: string) {
    return this.analyticsService.findOne(id);
  }

  @Patch(':id')
  @ApiResponse({ status: 200, description: 'Analytics atualizado com sucesso' })
  update(@Param('id') id: string, @Body() updateAnalyticsDto: UpdateAnalyticsDto) {
    return this.analyticsService.update(id, updateAnalyticsDto);
  }

  @Delete(':id')
  @ApiResponse({ status: 200, description: 'Analytics removido com sucesso' })
  remove(@Param('id') id: string) {
    return this.analyticsService.remove(id);
  }
}