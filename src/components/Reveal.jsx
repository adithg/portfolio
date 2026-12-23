import { useInView } from '../hooks';

export default function Reveal({ children, className = '', as: Tag = 'div', style }) {
  const [ref, inView] = useInView();
  return (
    <Tag ref={ref} className={`reveal${inView ? ' in' : ''} ${className}`.trim()} style={style}>
      {children}
    </Tag>
  );
}
