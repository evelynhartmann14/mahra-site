import React from 'react';
import {Composition, CalculateMetadataFunction} from 'remotion';
import {Reel, ReelProps, defaultReelProps} from './Reel';
import {Story, StoryProps, defaultStoryProps} from './Story';

const calc: CalculateMetadataFunction<ReelProps> = ({props}) => ({
  durationInFrames: Math.max(1, Math.round(props.durationSec * props.fps)),
  fps: props.fps,
  width: props.width,
  height: props.height,
});

const calcStory: CalculateMetadataFunction<StoryProps> = ({props}) => ({
  durationInFrames: Math.max(1, Math.round(props.durationSec * props.fps)), fps: props.fps, width: props.width, height: props.height,
});

export const Root: React.FC = () => (
  <>
  <Composition
    id="Story" component={Story} durationInFrames={300} fps={30} width={1080} height={1920}
    defaultProps={defaultStoryProps} calculateMetadata={calcStory}
  />
  <Composition
    id="Reel"
    component={Reel}
    durationInFrames={300}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={defaultReelProps}
    calculateMetadata={calc}
  />
  </>
);
