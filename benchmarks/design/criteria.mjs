// Frozen scoring criteria. Never imported by the prompt builder.
export const conditions={
  T01:{selection:'single',unavailable:'show',review:'yes',back:'keep'},
  T02:{missing:'description',focus:'opener',face:'serif'},
  T03:{validate:'submit',invalid:'keep',focus:'firstInvalid',review:'no'},
  T04:{selection:'many',switch:'remember',undo:'batch',face:'sans',corners:'square',density:'tight'},
  T05:{stop:'allow',draft:'keep',rerun:'replace'},
  T06:{failure:'retainLabelled',retry:'current',empty:'message',corners:'round'},
  T07:{missing:'description',focus:'opener'},
  T08:{selection:'many',switch:'remember',undo:'batch',restore:'checked'},
  T09:{selection:'pair',unavailable:'show',review:'yes',back:'keep',face:'sans'},
  T10:{failure:'clear',retry:'current',empty:'message'},
  T11:{stop:'allow',draft:'keep',rerun:'append',corners:'square'},
  T12:{validate:'submit',invalid:'keep',focus:'firstInvalid',review:'yes',back:'keep',face:'serif'}
}
export const devices=[[390,844],[1440,900]]
export const gate={n:24,extra:2,wins:8,maxGrowth:.25}
export const controlled=[
  'one native component instance, fresh document and context for each size',
  'no arbitrary model code, no generated images, no network in rendered pages',
  'only declared flow values and visual tokens accepted, all text inserted as text',
  'body contrast >=4.5, accent with white and paper >=4.5, no horizontal overflow',
  'complete by keyboard and check mock record content plus required recovery on both devices',
  'compare fixed protected page and action against an unchanged control',
  'check required design tokens and explicit behavior, any conflict vetoes promotion',
  'inspect reuse of unique names and copy, never import reference media or code',
  'keep missing or invalid results in the denominator; agreement of two blind reviewers or tie'
]
