import { Alert, Typography, notification as notifications } from 'antd';
import dayjs from 'dayjs';
//importing pdfmake to generate our PDF file
import pdfMake from 'pdfmake/build/pdfmake';
//importing the fonts whichever present inside vfs_fonts file
import pdfFonts from 'pdfmake/build/vfs_fonts';
import { Content, TDocumentDefinitions } from 'pdfmake/interfaces';
import { useEffect, useState } from 'react';
import { rtl } from '../../utils/helpers';
//importing the encoded font file into our project
import { amiri, amiriBold, arial, arialBold } from './fonts';

//Making use of all the fonts defined
pdfMake.vfs = pdfFonts.pdfMake.vfs;
//Adding our own font into the vfs
window.pdfMake.vfs['Arial.ttf'] = arial;
window.pdfMake.vfs['Arial-Bold.ttf'] = arialBold;
window.pdfMake.vfs['Amiri.ttf'] = amiri;
window.pdfMake.vfs['Amiri-Bold.ttf'] = amiriBold;

export const ActualSurveillance = () => {
  const [noData, setNoData] = useState(false);
  const [notification, contextHolder] = notifications.useNotification({
    maxCount: 1,
    placement: 'topLeft',
  });
  function printPDF(examsData: []) {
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
    var docDefinition: TDocumentDefinitions = {
      info: { title: 'قائمة المراقبة الفعلية' },
      pageSize: 'A4',
      language: 'arabe',
      //Specifying content of our file
      content: Object.entries(examsData)
        .map(([day, exams]: [any, any], index) => {
          return [
            { text: rtl('قائمة المراقبة الفعلية'), style: 'title' },
            {
              columns: [
                {
                  text: ` 18:00 ` + ' إلى:',
                  style: {
                    alignment: 'center',
                  },
                },

                {
                  text: ` 08:00 ` + ' من:',
                  style: {
                    alignment: 'center',
                  },
                },
                {
                  text: ` ${day} ` + ' اليوم:',
                },
              ],
              style: 'subtitle',
            },
            {
              table: {
                widths: [40, 40, 40, '*', '*', '*', 30],
                headerRows: 2,
                body: [
                  [
                    {
                      stack: [{ text: '‎', style: 'invisible' }, rtl('القاعة')],
                      style: 'tableHeader',
                      alignment: 'center',
                      rowSpan: 2,
                    },
                    {
                      text: rtl('الحصة'),
                      style: 'tableHeader',
                      colSpan: 2,
                      alignment: 'center',
                    },
                    {},

                    {
                      stack: [
                        { text: '‎', style: 'invisible' },
                        rtl('مادة الامتحان'),
                      ],
                      style: 'tableHeader',
                      alignment: 'center',
                      rowSpan: 2,
                    },
                    {
                      stack: [
                        { text: '‎', style: 'invisible' },
                        rtl('الاستاذ)ة( المراقب)ة('),
                      ],
                      style: 'tableHeader',
                      alignment: 'center',
                      rowSpan: 2,
                    },
                    {
                      stack: [
                        { text: '‎', style: 'invisible' },
                        rtl('مادة الاختصاص'),
                      ],
                      style: 'tableHeader',
                      alignment: 'center',
                      rowSpan: 2,
                    },
                    {
                      text: rtl('ع / ر'),
                      stack: [{ text: '‎', style: 'invisible' }, rtl('ع / ر')],
                      style: 'tableHeader',
                      alignment: 'center',
                      rowSpan: 2,
                    },
                  ],
                  [
                    '',
                    { text: 'إلى', alignment: 'center', style: 'tableHeader' },
                    { text: 'من', alignment: 'center', style: 'tableHeader' },
                    '',
                    '',
                    '',
                    '',
                  ],
                  ...exams.map((exam: any, index: number) => [
                    {
                      text: rtl(exam.classroom?.name || ''),
                      alignment: 'center',
                    },
                    {
                      text: dayjs(exam.endDate).utc().format('HH:mm'),
                      alignment: 'center',
                    },
                    {
                      text: dayjs(exam.startDate).utc().format('HH:mm'),
                      alignment: 'center',
                    },
                    rtl(exam.LevelSubject?.Subject?.name || ''),
                    rtl(exam.observer?.name || ''),
                    rtl(exam.observer?.speciality?.name || ''),
                    { text: index + 1, alignment: 'center' },
                  ]),
                ],
              },
              style: 'table',
            },
            index === Object.entries(examsData).length - 1
              ? {}
              : {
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
        title: {
          fontSize: 24,
          marginTop: 10,
          marginBottom: 15,
          alignment: 'center',
          bold: true,
        },
        subtitle: {
          fontSize: 13,
          bold: true,
          alignment: 'right',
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
          alignment: 'right',
          fontSize: 11,
        },
        tableHeader: {
          fontSize: 12,
          decoration: 'underline',
          bold: true,
        },
        invisible: {
          opacity: 0,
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
      groupedByDate: true,
    });

    window.electron.ipcRenderer.on('fetched-all-exams', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      console.log(res);

      if (!!Object.keys(res?.exams).length) printPDF(res.exams);
      else {
        setNoData(true);
      }
    });
    return () => {
      window.electron.ipcRenderer.removeAllListeners('fetched-all-exams');
    };
  }, []);

  return (
    <div>
      <div id="pdf-container" />
      {noData && (
        <Alert
          type="warning"
          message={<Typography.Text strong>لا توجد معطيات</Typography.Text>}
          showIcon
          description="قم ببرمجة الاسبوع المغلق أولاً"
        />
      )}
      {contextHolder}
    </div>
  );
};
