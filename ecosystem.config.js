module.exports = {
  apps: [
    {
      name: 'mario-bros-game',
      script: 'npx',
      args: 'serve . -l 3000',
      env: {
        NODE_ENV: 'production',
        PORT: 3000
      }
    }
  ]
};
