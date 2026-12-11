import MuxPlayer from '@mux/mux-player-react/lazy'
import Badge from './Badge.jsx'

// Vertical (9:16) intro video, streamed from Mux.
// Set VITE_MUX_PLAYBACK_ID in .env.local (Mux dashboard -> Assets -> Playback ID).
const PLAYBACK_ID = import.meta.env.VITE_MUX_PLAYBACK_ID

export default function VideoIntro({ t }) {
  const v = t.video
  return (
    <section id="video" className="section section--alt">
      <div className="container video-intro">
        <div className="video-intro__media">
        <div className="video-intro__frame">
          {PLAYBACK_ID ? (
            <MuxPlayer
              className="video-intro__player"
              playbackId={PLAYBACK_ID}
              streamType="on-demand"
              accentColor="#ffffff"
              title={v.aria}
              metadata={{ video_title: 'AI for Leaders intro' }}
              loading="viewport"
            />
          ) : (
            <div className="placeholder video-intro__ph">{v.placeholder}</div>
          )}
        </div>
        {v.note && (
          <p className="video-intro__note" role="note">
            <strong>{v.note.label}</strong> {v.note.text}
          </p>
        )}
        </div>
        <div className="video-intro__copy stack" style={{ gap: 20 }}>
          <div className="video-intro__head stack" style={{ gap: 20 }}>
            <Badge>{v.badge}</Badge>
            <h2 className="sec-title">{v.title}</h2>
          </div>
          <p className="lead">{v.sub}</p>
          <div>
            <a className="btn btn--primary" href="#learn">{v.cta}</a>
          </div>
        </div>
      </div>
    </section>
  )
}
