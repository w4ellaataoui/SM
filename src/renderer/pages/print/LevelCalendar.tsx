//importing pdfmake to generate our PDF file

import { Alert, Typography, notification } from 'antd';
import dayjs from 'dayjs';
import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
import { Content, TDocumentDefinitions } from 'pdfmake/interfaces';
import { useEffect, useState } from 'react';
import { rtl } from '../../utils/helpers';
import { amiri, amiriBold, arial, arialBold } from './fonts';

//importing the fonts whichever present inside vfs_fonts file

//importing the encoded font file into our project

//Making use of all the fonts defined
pdfMake.vfs = pdfFonts.pdfMake.vfs;
//Adding our own font into the vfs
window.pdfMake.vfs['Arial.ttf'] = arial;
window.pdfMake.vfs['Arial-Bold.ttf'] = arialBold;
window.pdfMake.vfs['Amiri.ttf'] = amiri;
window.pdfMake.vfs['Amiri-Bold.ttf'] = amiriBold;

export const LevelCalendar = () => {
  const [schoolData, setSchoolData] = useState<any>();
  const [trimester, setTrimester] = useState();
  const [noData, setNoData] = useState(false);

  function printPDF(calendar: any) {
    console.log('oooooooo', calendar);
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
    console.log('oook');
    const content = [
      {
        columns: [
          {
            style: 'header',
            width: '*',
            alignment: 'left',
            stack: [
              {
                text: rtl(
                  `السنة الدراسية: ${dayjs(schoolData?.academicYear?.[1]).format('YYYY')}/${dayjs(schoolData?.academicYear?.[0]).format('YYYY')}`,
                ),
                alignment: 'center',
              },
              {
                text: rtl(trimester || ''),
                alignment: 'center',
              },
            ],
          },
          {
            width: '*',
            text: '',
          },
          {
            alignment: 'center',
            style: 'header',
            width: 'auto',
            stack: [
              { alignement: 'center', text: rtl('وزارة التربية') },
              {
                alignement: 'center',
                text: rtl(
                  `المندوبية الجهوية للتربية ب${schoolData?.comission}`,
                ),
              },
              {
                alignement: 'center',
                text: rtl(`معهد ${schoolData?.name} ${schoolData?.town}`),
              },
            ],
          },
        ],
      },
      { text: rtl('رزنامة الفروض التأليفية'), style: 'title' },

      {
        width: 'auto',
        alignment: 'center',
        style: 'table',
        table: {
          widths: [45, 45, '*', '*', '*'],
          headerRows: 1,
          keepTogether: false, // Tries to keep rows together when possible
          pageBreakBefore: false, // Prevents unwanted page breaks
          body: [
            [
              {
                text: 'إلى',
                style: 'tableHeader',
                alignment: 'center',
                bold: true,
              },
              {
                text: ' الساعة من ',
                style: 'tableHeader',
                alignment: 'center',
                bold: true,
              },
              {
                text: 'الامتحان مادة ',
                style: 'tableHeader',
                bold: true,
              },
              {
                text: 'المستوى',
                style: 'tableHeader',
                alignment: 'center',
                bold: true,
              },
              {
                text: 'اليوم',
                style: 'tableHeader',
                alignment: 'center',
                bold: true,
              },
            ],
            ...Object.entries(calendar)
              //levelExams is an object with keys as levels and values as exams
              .map(([day, levelExams]: [any, any]) =>
                Object.entries(levelExams)
                  .map(([level, exams]: [any, any], levelIndex: number) =>
                    exams.map((exam: any, index: number) =>
                      index === 0
                        ? [
                            {
                              text: dayjs(exam.endDate).format('HH:mm'),
                              style: 'subject-cell',
                            },
                            {
                              text: dayjs(exam.startDate).format('HH:mm'),
                              style: 'subject-cell',
                            },
                            {
                              text: rtl(exam.LevelSubject?.Subject?.name),
                              style: 'subject-cell',
                            },
                            {
                              rowSpan: exams.length,
                              text: `${Array(Math.floor(exams.length / 2))
                                .fill(
                                  `
                                    `,
                                )
                                .join('')} ${rtl(level)}`,
                              alignement: 'right',
                              style: 'level-cell',
                            },

                            levelIndex === 0
                              ? {
                                  text: `${Array(
                                    Math.floor(
                                      (Object.values(levelExams).reduce(
                                        (acc, curr: any) => acc + curr.length,
                                        0,
                                      ) as number) / 2,
                                    ),
                                  )
                                    .fill(
                                      `
                                    `,
                                    )
                                    .join('')} ${day}`,
                                  rowSpan: Object.values(levelExams).reduce(
                                    (acc, curr: any) => acc + curr.length,
                                    0,
                                  ),
                                }
                              : '',
                          ]
                        : [
                            {
                              text: dayjs(exam.endDate).format('HH:mm'),
                              style: 'subject-cell',
                            },
                            {
                              text: dayjs(exam.startDate).format('HH:mm'),
                              style: 'subject-cell',
                            },
                            {
                              text: rtl(exam.LevelSubject?.Subject?.name),
                              style: 'subject-cell',
                            },
                            '',
                            '',
                          ],
                    ),
                  )
                  .flat(),
              )
              .flat(),
            // .reduce((accumulator, currentValue) => {
            //   return accumulator.concat(currentValue);
            // }, [])
            // .reduce((accumulator, currentValue) => {
            //   return accumulator.concat(currentValue);
            // }, []),
          ],
        },
      },
      // {
      //   text: 'التوصيات:',
      //   style: ['notice', 'underline', 'bold'],
      // },
      // {
      //   type: 'none',
      //   style: ['list'],
      //   ul: [
      //     rtl('* ' + 'الحضور قبل 15 دق من الوقت الفعلي لموعد إنطلاق الفروض.'),
      //     rtl(
      //       '* جلب كل الأدوات اللازمة للعمل - عدم مغادرة قاعة الامتحان خلال إجراء الامتحان.',
      //     ),
      //     rtl(
      //       '* عند تسليم ورقة التحرير إلى الأستاذ)ة( المراقب)ة( يجب الإمضاء على ورقة الحضور قبل مغادرة قاعة الامتحان.',
      //     ),
      //     rtl('* مغادرة المعهد عند انتهاء الاختبار.'),
      //   ],
      // },
      // {
      //   text: rtl('الغش فالامتحان:'),
      //   style: ['notice', 'underline', 'bold'],
      // },
      // {
      //   type: 'none',
      //   style: ['list'],
      //   ul: [
      //     rtl(
      //       'أ- محاولة الغش أو الغش الموصوف: إسناد صفر في الاختبار، إحالة على مجلس التربية الذي يقرر الرفت المؤقت',
      //     ),
      //     rtl(' من المؤسسة التربوية.'),
      //     rtl(
      //       'ب- العودة إلى الغش أو محاولته: الرفت النهائي من المؤسسة التربوية.',
      //     ),
      //     rtl(
      //       'ج- يمنع التوجه إلى قاعة الامتحان بأي جهاز إلكتروني أو وسيلة إتصال و كل مخالف لهذه التوصيات يعرض نفسه',
      //     ),
      //     rtl('لاجراءت الغش.'),
      //   ],
      // },
      // {
      //   text: ')ة( ' + 'المدير',
      //   style: ['signature'],
      // },
    ] as Content;

    var docDefinition: TDocumentDefinitions = {
      info: { title: 'رزنامة الفروض' },
      pageSize: 'A4',
      language: 'arabe',
      //Specifying content of our file
      content,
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
          fontSize: 22,
          marginTop: 10,
          marginBottom: 5,
          alignment: 'center',
          font: 'Amiri',
          bold: true,
        },
        subtitle: {
          fontSize: 11,
          alignment: 'center',
          font: 'Arial',
          bold: true,
        },
        bold: {
          bold: true,
        },
        underline: {
          decoration: 'underline',
        },

        table: {
          font: 'Arial',
          marginTop: 10,
          marginBottom: 15,
          fontSize: 12,
        },
        tableHeader: {
          fontSize: 12,
        },
        'subject-cell': {
          fillColor: '#f0f0f0',
        },
        'level-cell': {
          fillColor: '#e0e0e0',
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
    window.electron.ipcRenderer.sendMessage('fetch-all-exams', {
      asCalendar: true,
    });

    window.electron.ipcRenderer.on('fetched-all-exams', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      console.log(res);

      if (!!Object.keys(res?.calendar).length) printPDF(res.calendar);
      else {
        setNoData(true);
      }
    });
    return () => {
      window.electron.ipcRenderer.removeAllListeners('fetched-all-exams');
    };
  }, [schoolData, trimester]);
  useEffect(() => {
    const schoolData = window.electron.store.get('school');
    const trimester = window.electron.store.get('trimester');
    setSchoolData(schoolData);
    setTrimester(trimester);
  }, []);

  return (
    <div>
      <div id="pdf-container" />
      {noData && (
        <Alert
          type="warning"
          message={<Typography.Text strong>لا توجد معطيات</Typography.Text>}
          showIcon
          description="قم ببرمجة حصص المراقبة أولاً"
        />
      )}
    </div>
  );
};
