module.exports = {
  apps: [
    {
      name: 'legalconnect-api',
      script: 'dist/main.js',
      node_args: '--max-old-space-size=4096',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
