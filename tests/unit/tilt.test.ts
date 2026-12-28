/** Leitura do sensor: o celular na testa responde uma vez por inclinada, em pé ou deitado. */
import { expect, it } from 'vitest';
import { facing, readTilt, type Side } from '../../src/ui/game/tilt';

const answers = (path: [beta: number, gamma: number][]): Side[] => {
  let ready = false;
  return path.flatMap(([b, g]) => {
    const [next, side] = readTilt(ready, facing(b, g));
    ready = next;
    return side ? [side] : [];
  });
};

it('tela para o teto vale 1, em pé vale 0 e para o chão vale -1, em qualquer posição', () => {
  expect(facing(0, 0)).toBeCloseTo(1);
  expect(facing(90, 0)).toBeCloseTo(0);
  expect(facing(180, 0)).toBeCloseTo(-1);
  // Deitado, para os dois lados, e de cabeça para baixo.
  for (const [b, g] of [[0, 90], [0, -90], [-90, 0], [180, 89]] as const) expect(Math.abs(facing(b, g))).toBeLessThan(0.02);
});

it('cada inclinada responde uma vez, e só depois de voltar a ficar em pé', () => {
  expect(answers([[90, 0], [60, 0], [30, 0], [10, 0], [0, 0], [30, 0]])).toEqual(['cima']);
  expect(answers([[90, 0], [140, 0], [170, 0], [90, 0], [20, 0]])).toEqual(['baixo', 'cima']);
  expect(answers([[0, 90], [0, 30], [0, 88], [180, 20], [0, -85]])).toEqual(['cima', 'baixo']);
});

it('começar com o celular na mão, ou tremer na testa, não responde nada', () => {
  // Quem acabou de tocar em "Valendo" ainda está com a tela virada para cima.
  expect(answers([[20, 0], [10, 0], [40, 0]])).toEqual([]);
  expect(answers([[80, 5], [95, -8], [104, 3], [76, 10], [112, 0]])).toEqual([]);
  // Parado bem no limite, a leitura oscila sem contar de novo.
  expect(answers([[90, 0], [44, 0], [46, 0], [44, 0], [50, 0], [43, 0]])).toEqual(['cima']);
});
