// Side-effect module: sets window.SkullKing.
export {};

export interface SkCardSpec {
  type: 'number' | 'skullking' | 'pirate' | 'mermaid' | 'tigress' | 'escape' | 'kraken' | 'whitewhale';
  suit?: 'parrot' | 'treasure' | 'map' | 'jollyroger';
  rank?: number;
  name?: string;
}

declare global {
  interface Window {
    SkullKing: {
      cardHTML(card: SkCardSpec): string;
      createCard(card: SkCardSpec): HTMLElement;
      init(scope?: ParentNode): void;
      standardDeck(): SkCardSpec[];
    };
  }
}
