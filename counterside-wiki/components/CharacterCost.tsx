import Image from "next/image";
import styles from "./CharacterCost.module.css";

export default function CharacterCost({ cost }: { cost: string }) {
  return (
    <span className={styles.cost} role="img" aria-label={`코스트 ${cost}`} title={`출격 비용 ${cost}`}>
      <Image
        src="/unit/unit_info/NKM_UI_UNIT_SELECT_LIST_COST_BG.png"
        alt=""
        width={87}
        height={76}
        className={styles.background}
      />
      <span className={styles.value} aria-hidden="true">{cost}</span>
    </span>
  );
}
