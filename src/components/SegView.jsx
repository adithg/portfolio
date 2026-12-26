import { useState } from 'react';

const VIEWS = {
  Photo: ['/seg-photo.jpg', 'A table and two chairs in a small room'],
  Model: ['/seg-pred.jpg', 'The same room with the wall tinted red, floor green, table blue and chairs yellow'],
};

export default function SegView() {
  const [view, setView] = useState('Model');
  const [src, alt] = VIEWS[view];
  return (
    <div className="ls">
      <img className="ls-canvas" src={src} alt={alt} />
      <div className="ls-btns" role="group" aria-label="Segmentation view">
        {Object.keys(VIEWS).map(n => (
          <button key={n} aria-pressed={n === view} onClick={() => setView(n)}>
            {n}
          </button>
        ))}
      </div>
      <p className="ls-note">Real model output, mistakes included.</p>
    </div>
  );
}
