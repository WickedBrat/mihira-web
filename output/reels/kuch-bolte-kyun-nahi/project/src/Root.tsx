import { Composition, Still } from 'remotion';
import { Cover, Reel } from './Reel';
import { Real, RealCover, REAL_FPS, REAL_TOTAL } from './Real';
import { TOTAL } from './timing';
import { FPS } from './lib';
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="KuchBolteKyunNahi" component={Reel} durationInFrames={Math.round(TOTAL * FPS)} fps={FPS} width={1080} height={1920} />
    <Still id="Cover" component={Cover} width={1080} height={1920} />
    <Composition id="Real" component={Real} durationInFrames={Math.round(REAL_TOTAL * REAL_FPS)} fps={REAL_FPS} width={1080} height={1920} />
    <Still id="RealCover" component={RealCover} width={1080} height={1920} />
  </>
);
