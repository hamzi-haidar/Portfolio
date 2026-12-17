import HeroIntro from "./HeroIntro";
import Preloader from "./Preloader";
import SkillsBand from "./SkillsBand";
import Statement from "./Statement";
import Stats from "./Stats";

export default function Hero() {
  return (
    <>
      <Preloader />
      <HeroIntro />
      <SkillsBand />
      <Stats />
      <Statement />
    </>
  );
}
