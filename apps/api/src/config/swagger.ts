import swaggerJsdoc from 'swagger-jsdoc';
import { env } from './env';

const swaggerOptions: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Wedora Platform API',
      version: '1.0.0',
      description:
        'Multi-tenant Indian wedding experience API powering Wedora Connect (18+ opt-in matchmaking) and Wedora Dreams (beneficiary-settled gift goals).',
    },
    servers: [
      {
        url: `http://localhost:${env.PORT}`,
        description: 'Local Development API',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  apis: ['./src/modules/**/*.ts'],
};

export const swaggerSpec = swaggerJsdoc(swaggerOptions);
