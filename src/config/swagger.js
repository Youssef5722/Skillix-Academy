import swaggerJsdoc from 'swagger-jsdoc';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Sillix Academy API',
      version: '1.0.0',
      description: 'Backend REST API for Sillix Academy online courses platform',
    },
    servers: [
      {
        url: `http://localhost:${process.env.PORT || 5000}/api/v1`,
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT access token',
        },
      },
    },
    security: [{ BearerAuth: [] }],
  },
  apis: [
    './src/modules/user/user.routes.js',
    './src/modules/course/course.routes.js',
    './src/modules/levels/level.routes.js',
    './src/modules/months/month.routes.js',
    './src/modules/session/session.routes.js',
    './src/modules/content/content.routes.js',
    './src/modules/enrollment/enrollment.routes.js',
    './src/modules/contentProgress/contentProgress.routes.js',
    './src/modules/reviews/review.routes.js',
    './src/modules/notifications/notification.routes.js',
    './src/modules/systemSettings/systemSetting.routes.js',
  ],
};

export const swaggerSpec = swaggerJsdoc(options);
