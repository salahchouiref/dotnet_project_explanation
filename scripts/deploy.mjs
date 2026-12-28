// Publishes the folder dist on GitHub Pages: npm run deploy
import ghpages from 'gh-pages';

// Some files have a path that is too long for Windows. Git accepts them with this setting.
process.env.GIT_CONFIG_COUNT = '1';
process.env.GIT_CONFIG_KEY_0 = 'core.longpaths';
process.env.GIT_CONFIG_VALUE_0 = 'true';

await ghpages.publish('dist', { dotfiles: true, message: 'Publish the site' });
console.log('Published');
