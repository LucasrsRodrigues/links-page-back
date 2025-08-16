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
  Query,
  ParseBoolPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { LinksService } from './links.service';
import { CreateLinkDto, UpdateLinkDto, ReorderLinksDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Throttle } from '@nestjs/throttler';

@ApiTags('Links')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('links')
export class LinksController {
  constructor(private readonly linksService: LinksService) { }

  @Post()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiResponse({ status: 201, description: 'Link criado com sucesso' })
  create(@Request() req, @Body() createLinkDto: CreateLinkDto) {
    return this.linksService.create(req.user.id, createLinkDto);
  }

  @Get()
  @ApiQuery({ name: 'includeInactive', required: false, type: Boolean })
  @ApiResponse({ status: 200, description: 'Lista de links do usuário' })
  findAll(
    @Request() req,
    @Query('includeInactive', new ParseBoolPipe({ optional: true }))
    includeInactive?: boolean,
  ) {
    return this.linksService.findAllByUser(req.user.id, includeInactive);
  }

  @Get(':id')
  @ApiParam({ name: 'id', description: 'ID do link' })
  @ApiResponse({ status: 200, description: 'Detalhes do link' })
  findOne(@Param('id') id: string, @Request() req) {
    return this.linksService.findOne(id, req.user.id);
  }


  @Get(':id/stats')
  @ApiParam({ name: 'id', description: 'ID do link' })
  @ApiResponse({ status: 200, description: 'Estatísticas detalhadas do link' })
  getStats(@Param('id') id: string, @Request() req) {
    return this.linksService.getDetailedStats(id, req.user.id);
  }

  @Patch(':id')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiParam({ name: 'id', description: 'ID do link' })
  @ApiResponse({ status: 200, description: 'Link atualizado com sucesso' })
  update(
    @Param('id') id: string,
    @Request() req,
    @Body() updateLinkDto: UpdateLinkDto,
  ) {
    return this.linksService.update(id, req.user.id, updateLinkDto);
  }

  @Delete(':id')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiParam({ name: 'id', description: 'ID do link' })
  @ApiResponse({ status: 200, description: 'Link removido com sucesso' })
  remove(@Param('id') id: string, @Request() req) {
    return this.linksService.remove(id, req.user.id);
  }

  @Patch('reorder')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiResponse({ status: 200, description: 'Links reordenados com sucesso' })
  reorder(@Request() req, @Body() reorderDto: ReorderLinksDto) {
    return this.linksService.reorder(req.user.id, reorderDto.linkIds);
  }
}