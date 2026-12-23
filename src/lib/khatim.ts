/** One eight-pointed star, sized so its tips meet the neighbouring tiles when repeated. */
export function khatimPath(size: number): string {
  const center = size / 2;
  const inner = (center * Math.cos(Math.PI / 4)) / Math.cos(Math.PI / 8);
  const points = Array.from({ length: 16 }, (_, i) => {
    const radius = i % 2 ? inner : center;
    const angle = ((i * 22.5 - 90) * Math.PI) / 180;
    return `${(center + radius * Math.cos(angle)).toFixed(2)} ${(center + radius * Math.sin(angle)).toFixed(2)}`;
  });
  return `M${points.join("L")}Z`;
}
