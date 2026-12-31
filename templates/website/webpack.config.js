const path = require('node:path')
const fs = require('node:fs')
const CopyWebpackPlugin = require('copy-webpack-plugin')

const entries = {}
const srcDir = path.join(__dirname, 'src')
fs.readdirSync(srcDir)
  .filter(
    (dir) =>
      !dir.startsWith('__') && fs.statSync(path.join(srcDir, dir)).isDirectory(),
  )
  .forEach((dir) => {
    entries[dir] = `./${path.join('src', dir, dir)}`
  })

module.exports = (_env, argv = {}) => {
  const isProd = argv.mode === 'production'

  return {
    target: 'web',
    entry: entries,
    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: '[name]/[name].js',
      publicPath: '/dist/',
    },
    devtool: isProd ? false : 'inline-source-map',
    devServer: {
      server: 'https',
      port: 3000,
      devMiddleware: {
        publicPath: '/websites/dist/',
      },
    },
    resolve: {
      extensions: ['.ts', '.tsx', '.js'],
      alias: {
        'azure-devops-extension-sdk': path.resolve('node_modules/azure-devops-extension-sdk'),
      },
    },
    performance: {
      hints: false,
    },
    stats: {
      warnings: false,
    },
    module: {
      rules: [
        {
          test: /\.tsx?$/,
          use: 'ts-loader',
          exclude: /node_modules/,
        },
        {
          test: /\.scss$/,
          use: [
            'style-loader',
            'css-loader',
            'azure-devops-ui/buildScripts/css-variables-loader',
            {
              loader: 'sass-loader',
              options: {
                sassOptions: {
                  loadPaths: [path.resolve(__dirname), path.resolve(__dirname, 'node_modules')],
                  silenceDeprecations: ['import', 'legacy-js-api'],
                },
              },
            },
          ],
        },
        {
          test: /\.css$/,
          use: ['style-loader', 'css-loader'],
        },
        {
          test: /\.woff2?$/,
          type: 'asset/inline',
        },
        {
          test: /\.html$/,
          type: 'asset/resource',
        },
      ],
    },
    plugins: [
      new CopyWebpackPlugin({
        patterns: [{ from: '**/*.html', context: 'src' }],
      }),
    ],
  }
}
