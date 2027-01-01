import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Cropper from 'react-easy-crop';
import { Crop, ImagePlus, Minus, Plus, RotateCcw, X } from 'lucide-react';

// Only the applied pixels go into the saved document. Keep the source
// in this editor for readjustments without progressively losing quality.
function encode(image, area, logo) {
  const canvas = document.createElement('canvas');
  const { x, y, width, height } = area;
  let scale = Math.min(1, (logo ? 512 : 1600) / Math.max(width, height));
  for (let i = 0; i < 7; i++) {
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    if (!logo) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(image, x, y, width, height, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL(logo ? 'image/png' : 'image/jpeg', .89);
    if (data !== 'data:,' && data.length <= (logo ? 900000 : 600000)) return data;
    scale *= .78;
  }
  throw new Error('Try a smaller image.');
}

function CropDialog({ source, kind, previous, onApply, onCancel }) {
  const dialog = useRef(null);
  const image = useRef(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState(null);
  const [error, setError] = useState('');
  const [natural, setNatural] = useState(null);
  const logo = kind === 'logo';
  const [square, setSquare] = useState(previous?.square || false);
  const aspect = logo ? (square ? 1 : natural) : kind === 'photo' ? 1.75 * .46 : 1.75;

  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    const img = new Image();
    image.current = img;
    img.onload = () => setNatural(img.naturalWidth / img.naturalHeight);
    img.onerror = () => setError('Could not open this image. Try a PNG or JPEG.');
    img.src = source;
    return () => {
      img.onload = img.onerror = null;
      node.close();
    };
  }, [source]);

  const reset = () => {
    setPosition({ x: 0, y: 0 });
    setZoom(1);
  };
  const apply = () => {
    try {
      const pixels = area.pixels;
      if (pixels.width < 1 || pixels.height < 1) throw new Error('Try a larger image.');
      onApply(encode(image.current, pixels, logo), { ...area, square });
    } catch {
      setError('Could not apply this crop. Try a different image.');
    }
  };

  return createPortal(
    <dialog className="modal crop-dialog" ref={dialog} aria-labelledby="crop-heading" onCancel={onCancel}>
      <div className="modal-body">
        <button className="modal-close" aria-label="Close crop" onClick={onCancel}><X size={20} /></button>
        <h2 id="crop-heading">Crop {kind}</h2>
        <p className="sub">Drag to position. Pinch or use the slider to zoom.</p>
        <div className={'crop-stage ' + kind + (logo ? ' transparent-grid' : '')}>
          {natural && <Cropper image={source} crop={position} zoom={zoom} aspect={aspect} maxZoom={5}
            onCropChange={setPosition} onZoomChange={setZoom} keyboardStep={5}
            initialCroppedAreaPercentages={previous?.percent}
            onCropAreaChange={(percent, pixels) => setArea({ percent, pixels })}
            cropperProps={{ 'aria-label': 'Move image with arrow keys' }} />}
        </div>
        <div className="crop-zoom">
          <button aria-label="Zoom out" onClick={() => setZoom(Math.max(1, zoom - .25))}><Minus size={17}/></button>
          <input aria-label="Zoom" type="range" min="1" max="5" step=".01" value={zoom}
            onChange={event => setZoom(Number(event.target.value))} />
          <button aria-label="Zoom in" onClick={() => setZoom(Math.min(5, zoom + .25))}><Plus size={17}/></button>
          <output>{Math.round(zoom * 100)}%</output>
        </div>
        {logo && <label className="mark-option"><input type="checkbox" checked={square}
          onChange={event => { reset(); setSquare(event.target.checked); }}/> Square crop</label>}
        {error && <p className="field-error" role="alert">{error}</p>}
        <div className="crop-actions">
          <button onClick={reset}><RotateCcw size={15}/> Reset</button>
          <button className="btn" onClick={onCancel}>Cancel</button>
          <button className="btn btn-primary" disabled={!area} onClick={apply}>Apply crop</button>
        </div>
      </div>
    </dialog>, document.body
  );
}

export default function ImageControl({ kind, value, fallback = '', onChange }) {
  const [error, setError] = useState('');
  const [draft, setDraft] = useState(null);
  const [original, setOriginal] = useState(null);
  const source = value === 'none' ? '' : value || fallback;

  // Pending and applied object URLs have separate lifetimes. Revoke a URL
  // only when neither the dialog nor the current card still references it.
  const urls = useRef(new Set());
  useEffect(() => {
    for (const url of urls.current) {
      if (url !== draft?.source && url !== original?.source) {
        URL.revokeObjectURL(url);
        urls.current.delete(url);
      }
    }
  }, [draft, original]);
  useEffect(() => {
    const active = urls.current;
    return () => active.forEach(url => URL.revokeObjectURL(url));
  }, []);

  const upload = event => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return setError('Choose an image file.');
    if (file.size > 8 * 1024 * 1024) return setError('Choose an image smaller than 8 MB.');
    setError('');
    const url = URL.createObjectURL(file);
    urls.current.add(url);
    setDraft({ source: url });
  };
  function clear(next) {
    setOriginal(null);
    setError('');
    onChange(next);
  }
  return (
    <div className="image-control">
      <label className="upload">
        <input type="file" className="sr-only" accept="image/png,image/svg+xml,image/webp,image/jpeg"
          aria-label={'Upload ' + kind} onChange={upload} />
        <span>{source ? <img alt="" src={source} /> : <ImagePlus size={21} />}</span>
        <span>{(source ? 'Replace ' : 'Upload ') + kind}
          <small>{kind === 'photo' ? 'Portrait frame' : kind === 'background' ? 'Full card · 7 × 4' : 'PNG, SVG, WebP or JPEG'}</small>
        </span>
      </label>
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="image-links">
        {source && <button type="button" aria-label={'Crop ' + kind}
          onClick={() => setDraft(original || { source })}><Crop size={14} /> Crop</button>}
        {source && <button type="button" aria-label={'Remove ' + kind} onClick={() => clear(fallback ? 'none' : '')}>Remove</button>}
        {fallback && value && <button type="button" onClick={() => clear('')}>Restore original</button>}
      </div>
      {draft && <CropDialog source={draft.source} kind={kind} previous={draft.area}
        onCancel={() => setDraft(null)}
        onApply={(data, area) => {
          setOriginal({ source: draft.source, area });
          setDraft(null);
          onChange(data);
        }} />}
    </div>
  );
}
