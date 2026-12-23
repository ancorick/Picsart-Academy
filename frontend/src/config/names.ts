// Which first names are women's, as the schedule writes them (Armenian ones in Latin letters, each in several spellings).
// Only what is worn on the map asks (wear.ts): a name not here gets nothing of a woman's, so one forgotten is dressed
// plainly, never wrongly. Names borne by both (Sasha) are left out on purpose.

const HERS: ReadonlySet<string> = new Set(
  `ada agapi aida alina alisa alla alvard amalia amalya ana anahit anait anastasia angela angelina ani anna anne annie anush anushik
  araksya araqsya arevik arina armenuhi armine arpi arpine arusyak asmik asya astghik astrik christina christine diana dianna
  edith ekaterina elena eliza elizabeth elina ella elmira emilia emily emma erna eva evelina gayane gohar greta hasmik
  hayarpi hayastan haykanush heghine helen hermine hranush hripsime inessa inga irina iren irena iskuhi izabella jasmine
  jemma julia julieta karina karine kate katya knarik kristina kristine lana lara larisa laura liana lia lida lidia lika
  lilia lilit lilith liliya lily liza luiza lucine lusine lusya madlena maga manan mane mari maria mariam marianna
  marie marina marine margarit margarita marta mary maryam maya melanie meline meri milena mira monika nadia nadya naira
  nana nane nara nare narine natali natalia natalie natalya natela nazeli nelli nelly nina nona nora nune nuneh nuard nvard
  oksana olga ofelya ophelia parandzem polina qristine ripsime rima rita roza rosa ruzan ruzanna sara sarah satenik seda
  shoghik shushan shushanik silva siranush sirarpi sirun sofi sofia sofya sona sonya sophia sophie srbuhi stella susan
  susanna svetlana syune syunik syuniq syuzanna syuzi taguhi takuhi tamar tamara tatev tatevik tatiana tatyana tehmine tereza tsovinar
  valentina varduhi vardui varsenik varsik vera victoria viktoria vika violeta yana yelena yeva yulia zabel zara zarine
  zarina zaruhi zhanna zina zoya zvart`.split(/\s+/),
);

/** Is it a woman's name: "Tamara Babayan". Not known: no. */
export function isHerName(name: string | null | undefined): boolean {
  const first = (name ?? "").trim().split(/\s+/, 1).join().toLowerCase();
  return HERS.has(first) || /.uhi$/.test(first);
}
