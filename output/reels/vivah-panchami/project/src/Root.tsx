import { Composition, Still } from 'remotion';
import { Reel } from './Composition';
export const RemotionRoot: React.FC = () => <>
  <Composition id="VivahPanchami" component={Reel} durationInFrames={540} fps={30} width={1080} height={1920} />
  <Still id="Cover" component={Reel} width={1080} height={1920} defaultProps={{cover:true}} />
</>;
