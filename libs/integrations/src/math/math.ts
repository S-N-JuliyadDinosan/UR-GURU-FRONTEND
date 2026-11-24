import katex from 'katex';
export function renderEquation(latex: string): string { return katex.renderToString(latex, {throwOnError:false,trust:false,output:'htmlAndMathml'}); }
