export interface LinkData {
  id: string;
  title: string;
  url: string;
  description?: string | null; // Permitir null também
  icon: string;
  color: string;
  position: number;
  isActive: boolean;
  clicks: number;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
  user?: {
    id: string;
    username: string;
    name: string;
  };
  _count?: {
    analytics: number; // Nome correto da tabela
  };
}