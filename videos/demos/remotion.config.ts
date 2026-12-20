import {Config} from '@remotion/cli/config';
Config.setChromiumOpenGlRenderer('angle');
// The cloud container's pre-installed Chromium (Remotion's own download is blocked there).
if (process.env.MOE_CHROME) Config.setBrowserExecutable(process.env.MOE_CHROME);
Config.setVideoImageFormat('jpeg');
