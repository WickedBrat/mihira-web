import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/fonts';
import type { Caption } from '@remotion/captions';
import captionData from './captions.json';

loadFont({ family: 'Fraunces', url: staticFile('Fraunces.ttf'), weight: '500' });
loadFont({ family: 'Google Sans', url: staticFile('GoogleSans.ttf'), weight: '500' });
const captions: Caption[] = captionData;
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const cream = '#fff5e7';
const ink = '#503323';
const ease = Easing.bezier(0.22, 1, 0.36, 1);

const CaptionBlock: React.FC<{frame: number; fps: number}> = ({frame, fps}) => {
  const ms = frame / fps * 1000;
  const index = Math.max(0, captions.findIndex(c => ms >= c.startMs && ms < c.endMs));
  const caption = captions[index];
  const start = caption.startMs / 1000 * fps;
  const end = caption.endMs / 1000 * fps;
  const opacity = Math.min(
    interpolate(frame, [start, start + 10], [index === 0 ? 1 : 0, 1], clamp),
    index === 3 ? 1 : interpolate(frame, [end - 7, end], [1, 0], clamp),
  );
  const y = interpolate(frame, [start, start + 22], [index === 0 ? 0 : 24, 0], {...clamp, easing: ease});
  return <div style={{position:'absolute', top:index===3?1260:1320, left:90, right:140, opacity, transform:`translateY(${y}px)`, color:ink}}>
    <div style={{fontFamily:'Google Sans',fontSize:25,letterSpacing:5,textTransform:'uppercase',color:'#996b44',marginBottom:28}}>
      {index===0?'A sacred story':index===1?'Vivah Panchami':index===2?'Carry it into your day':'Explore the calendar'}
    </div>
    <div style={{fontFamily:'Fraunces',fontSize:index===3?76:78,lineHeight:1.13,letterSpacing:-2.5,whiteSpace:'pre-line',fontWeight:500}}>{caption.text}</div>
    {index===3 && <div style={{fontFamily:'Google Sans',fontSize:30,marginTop:40,color:'#835635'}}>getmihira.com</div>}
  </div>;
};

export const Reel: React.FC<{cover?:boolean}> = ({cover=false}) => {
  const current = useCurrentFrame();
  const {fps} = useVideoConfig();
  const frame = cover?50:current;
  const seconds = frame/fps;
  const closing = cover?0:interpolate(seconds,[13.8,15],[0,1],{...clamp,easing:ease});
  const scale = interpolate(frame,[0,540],[1.015,1.095],clamp);
  const drift = interpolate(frame,[0,540],[0,-45],clamp);
  return <AbsoluteFill style={{backgroundColor:cream,overflow:'hidden'}}>
    <Img src={staticFile('artwork.png')} style={{position:'absolute',width:1080,height:1620,objectFit:'cover',top:drift,transform:`scale(${scale})`,transformOrigin:'50% 28%',opacity:1-closing*0.32}} />
    <AbsoluteFill style={{background:'linear-gradient(180deg, rgba(255,245,231,0.08) 0%, rgba(255,245,231,0) 48%, rgba(255,245,231,0.82) 66%, #fff5e7 77%)'}} />
    <div style={{position:'absolute',left:90,top:130,fontFamily:'Fraunces',fontSize:40,fontWeight:500,letterSpacing:-1,color:ink,opacity:1-closing}}>mihira</div>
    <div style={{position:'absolute',right:140,top:144,fontFamily:'Google Sans',fontSize:23,letterSpacing:4,color:'#77513b',opacity:1-closing}}>SACRED DAYS</div>
    <div style={{position:'absolute',top:1274,left:90,width:70,height:2,background:'#b68552',opacity:1-closing}} />
    {cover ? <div style={{position:'absolute',left:90,right:140,top:1290,color:ink}}>
      <div style={{fontFamily:'Google Sans',fontSize:26,letterSpacing:5,marginBottom:26}}>THE STORY BEHIND</div>
      <div style={{fontFamily:'Fraunces',fontSize:110,lineHeight:1.04,letterSpacing:-4}}>Vivah<br/>Panchami</div>
    </div> : <CaptionBlock frame={frame} fps={fps}/>}
    {!cover && <div style={{position:'absolute',top:1125,left:90,fontFamily:'Fraunces',fontSize:96,letterSpacing:-4,color:ink,opacity:closing}}>mihira</div>}
    <div style={{position:'absolute',bottom:260,left:90,fontFamily:'Google Sans',fontSize:24,color:'#99785d',letterSpacing:1.2,opacity:cover?1:1-closing}}>Ancient wisdom. Everyday life.</div>
  </AbsoluteFill>;
};
