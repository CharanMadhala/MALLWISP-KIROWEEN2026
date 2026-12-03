import { Badge } from '../Badge/Badge';
import { HideBixSwitch } from '../BixSprite/HideBixSwitch';
import { BrandMark } from '../BrandMark/BrandMark';
import styles from './Footer.module.css';

export function Footer() {
  return (
    <footer className={styles.ftr}>
      <BrandMark size="footer" />
      <div className={styles.labels}>
        <Badge>Prototype data, not affiliated with any real mall or brand</Badge>
        <Badge>Demo prices</Badge>
        <Badge>Schematic map, not an official floor plan</Badge>
        <Badge>Product photos are openly licensed; credits in each product's details</Badge>
      </div>
      <HideBixSwitch />
    </footer>
  );
}
