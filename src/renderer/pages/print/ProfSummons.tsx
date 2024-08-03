//importing pdfmake to generate our PDF file
import pdfMake from 'pdfmake/build/pdfmake';
//importing the fonts whichever present inside vfs_fonts file
import pdfFonts from 'pdfmake/build/vfs_fonts';
//importing the encoded font file into our project
import { amiri, amiriBold, arial, arialBold } from './fonts';
import { Content, TDocumentDefinitions } from 'pdfmake/interfaces';
import { useEffect, useState } from 'react';
import dayjs from 'dayjs';

//Making use of all the fonts defined
pdfMake.vfs = pdfFonts.pdfMake.vfs;
//Adding our own font into the vfs
window.pdfMake.vfs['Arial.ttf'] = arial;
window.pdfMake.vfs['Arial-Bold.ttf'] = arialBold;
window.pdfMake.vfs['Amiri.ttf'] = amiri;
window.pdfMake.vfs['Amiri-Bold.ttf'] = amiriBold;

export const ProfSummons = () => {
  const [schoolData, setSchoolData] = useState<any>();
  const [trimester, setTrimester] = useState();

  function printPDF(profSummons: []) {
    //Specifying the fonts which we are going to use in our PDF
    pdfMake.fonts = {
      Arial: {
        normal: 'Arial.ttf',
        bold: 'Arial-Bold.ttf',
        italics: 'Arial.ttf',
        bolditalics: 'Arial-Bold.ttf',
      },
      Amiri: {
        normal: 'Amiri.ttf',
        bold: 'Amiri-Bold.ttf',
      },
    };
    //Defining the text which we need to include in our PDF
    const rtl = (text: string) => text.split(' ').reverse().join('  ');
    var docDefinition: TDocumentDefinitions = {
      info: { title: 'summons' },
      pageSize: 'A4',
      language: 'arabe',
      //Specifying content of our file
      content: profSummons
        .map((profData: any) => {
          const profSurveillance = profData.surveillance.reduce(
            (acc: any, session: any) => {
              const startDate = dayjs(session.startDate).format('MM-DD-dddd');
              if (!acc[startDate]) {
                acc[startDate] = [];
              }
              acc[startDate].push(session);
              return acc;
            },
            {},
          );
          return [
            {
              columns: [
                {
                  style: 'header',
                  stack: [
                    ' ',
                    rtl(
                      `السنة الدراسية: ${dayjs(schoolData?.academicYear?.[1]).format('YYYY')}/${dayjs(schoolData.academicYear?.[0]).format('YYYY')}`,
                    ),
                  ],
                },
                {
                  alignment: 'center',
                  style: 'header',
                  width: 'auto',
                  stack: [
                    rtl('وزارة التربية'),
                    rtl(`المندوبية الجهوية للتربية ب${schoolData?.comission}`),
                    rtl(`معهد ${schoolData?.name} ${schoolData?.town}`),
                  ],
                },
              ],
            },
            { text: rtl('إستدعاء لمراقبة الفروض التأليفية'), style: 'title' },
            {
              text: rtl(
                `من مدير)ة( معهد ${schoolData.name} ${schoolData.town}`,
              ),
              style: ['subtitle', 'bold', 'underline'],
            },

            {
              stack: [
                rtl(`)إلى السيد)ة ${profData.name}`),
                rtl(
                  `وبعد، أتشرف باستدعائكـم لمراقبة الفروض التأليفية للأسبوع المغلق لـ` +
                    `${trimester} طبقا للرزنامة التالية:`,
                ),
              ],
              style: 'subtitle',
            },
            {
              columns: [
                {
                  width: '*',
                  text: '',
                },
                {
                  width: 'auto',
                  alignment: 'center',
                  style: 'table',
                  table: {
                    widths: [150, 150, 150],
                    body: [
                      [
                        {
                          text: 'إلى',
                          style: 'tableHeader',
                          alignment: 'center',
                        },
                        {
                          text: 'من بداية ',
                          style: 'tableHeader',
                          alignment: 'center',
                        },
                        {
                          text: 'اليوم',
                          style: 'tableHeader',
                          alignment: 'center',
                        },
                      ],
                      ...Object.entries(profSurveillance)
                        .map(([day, exams]: [any, any]) =>
                          [
                            [
                              dayjs.utc(exams[0].endDate).format('HH:mm'),
                              dayjs.utc(exams[0].startDate).format('HH:mm'),
                              {
                                rowSpan: exams.length,
                                text: `${Array(exams.length - 1)
                                  .fill(
                                    `
                                  `,
                                  )
                                  .join('')} ${day}`,
                                // alignment: 'center',
                              },
                            ],
                          ].concat(
                            exams
                              .slice(1)
                              .map((exam: any) => [
                                dayjs.utc(exam.endDate).format('HH:mm'),
                                dayjs.utc(exam.startDate).format('HH:mm'),
                                '',
                              ]),
                          ),
                        )
                        .reduce((accumulator, currentValue) => {
                          return accumulator.concat(currentValue);
                        }, []),
                    ],
                  },
                  layout: {
                    paddingTop: function (i: number) {
                      // return i === 0 ? 0 : 8;
                      return 5;
                    },
                    paddingBottom: function (i: number) {
                      return 5;
                    },
                  },
                },
              ],
            },
            {
              text: '',
              pageBreak: 'after',
            },
          ];
        })
        .flat() as Content,
      //Specifying our imported font as default style
      defaultStyle: {
        font: 'Arial',
        fontSize: 12,
      },
      styles: {
        header: {
          font: 'Amiri',
          lineHeight: 0.8,
          bold: true,
        },
        title: {
          fontSize: 24,
          marginTop: 10,
          marginBottom: 15,
          alignment: 'center',
          bold: true,
        },
        subtitle: {
          fontSize: 11,
          alignment: 'center',
          font: 'Amiri',
        },
        bold: {
          bold: true,
        },
        underline: {
          decoration: 'underline',
        },
        table: {
          font: 'Arial',
          // alignment: 'center',
          marginTop: 10,
          marginBottom: 30,
          fontSize: 12,
        },
        tableHeader: {
          fontSize: 12,
        },
      },
    };
    //Creating pdf with pdfmake and downloading it
    //
    const pdfDocGenerator = pdfMake.createPdf(docDefinition);
    pdfDocGenerator.getDataUrl((dataUrl) => {
      const targetElement = document.querySelector('#pdf-container');
      if (targetElement?.hasChildNodes()) return;
      const iframe = document.createElement('iframe');
      iframe.src = dataUrl;
      targetElement?.appendChild(iframe);
    });
  }
  useEffect(() => {
    window.electron.ipcRenderer.sendMessage('fetch-prof-surveillance');
    window.electron.ipcRenderer.on('fetched-prof-surveillance', (res: any) => {
      printPDF(res?.data);
    });

    return () => {
      window.electron.ipcRenderer.removeAllListeners(
        'fetched-prof-surveillance',
      );
      const targetElement = document.querySelector('#pdf-container');
      debugger;
      if (!targetElement) return;
      targetElement.innerHTML = '';
    };
  }, [schoolData, trimester]);
  useEffect(() => {
    const schoolData = window.electron.store.get('school');
    const trimester = window.electron.store.get('trimester');
    setSchoolData(schoolData);
    setTrimester(trimester);
  }, []);
  // return <button onClick={printPDF}>printPDF</button>;
  return (
    <div>
      <div id="pdf-container" />
    </div>
  );
};
