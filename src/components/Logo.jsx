import logo from '@/assets/landing/logo.svg'
import mask from '@/assets/landing/logo-mask.svg'
import pupil from '@/assets/landing/logo-pupil.svg'

/** The eye symbol. With `blink`, its upper lid closes for a moment every few seconds (see `blink` in index.css). */
export default function Logo({ blink = false }) {
  return (
    <span className="relative block size-[38px] shrink-0 overflow-clip" aria-hidden="true">
      <img src={logo} alt="" className="absolute inset-0 block max-w-none" />
      <span
        className="absolute top-[4.03px] left-[8.3px] block size-[21.4px]"
        style={{ maskImage: `url("${mask}")`, maskRepeat: 'no-repeat', maskPosition: '-12.101px 7.366px', maskSize: '45.6px 15.2px' }}
      >
        <img src={pupil} alt="" className="block max-w-none" />
      </span>
      {blink && (
        <span className="absolute inset-0 hidden overflow-hidden rounded-full motion-safe:block">
          <span className="absolute inset-0 animate-blink bg-primary [clip-path:inset(100%)]" />
        </span>
      )}
    </span>
  )
}
