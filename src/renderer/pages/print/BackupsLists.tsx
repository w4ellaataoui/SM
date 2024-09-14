//importing pdfmake to generate our PDF file
import pdfMake from 'pdfmake/build/pdfmake';
//importing the fonts whichever present inside vfs_fonts file
import pdfFonts from 'pdfmake/build/vfs_fonts';
//importing the encoded font file into our project
import { amiri, amiriBold, arial, arialBold } from './fonts';
import { Content, TDocumentDefinitions } from 'pdfmake/interfaces';
import { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import { Alert, Typography, notification as notifications } from 'antd';
import { rtl } from '../../utils/helpers';

//Making use of all the fonts defined
pdfMake.vfs = pdfFonts.pdfMake.vfs;
//Adding our own font into the vfs
window.pdfMake.vfs['Arial.ttf'] = arial;
window.pdfMake.vfs['Arial-Bold.ttf'] = arialBold;
window.pdfMake.vfs['Amiri.ttf'] = amiri;
window.pdfMake.vfs['Amiri-Bold.ttf'] = amiriBold;

export const BackupsLists = () => {
  const [noData, setNoData] = useState(false);
  const [notification, contextHolder] = notifications.useNotification({
    maxCount: 1,
    placement: 'topLeft',
  });
  function printPDF(backupsData: []) {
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
      info: { title: 'قائمة الاحتياط' },
      pageSize: 'A4',
      language: 'arabe',
      //Specifying content of our file
      content: Object.entries(backupsData)
        .map(([day, backups]: [any, any], index) => {
          return [
            {
              columns: [
                {
                  text: ` ${day}`,
                  style: 'subtitle',
                  width: 90,
                },
                { text: rtl('قائمة الاحتياط'), style: 'title', width: '*' },
              ],
            },
            {
              table: {
                widths: [40, 40, '*', 160],
                headerRows: 1,
                body: [
                  [
                    {
                      text: rtl('إلى'),
                      style: 'tableHeader',
                      alignment: 'center',
                    },
                    {
                      text: rtl('بداية من'),
                      style: 'tableHeader',
                      alignment: 'center',
                    },
                    {
                      text: rtl('الاستاذ'),
                      style: 'tableHeader',
                      alignment: 'right',
                    },
                    {
                      text: rtl('المادة'),
                      style: 'tableHeader',
                      alignment: 'right',
                    },
                  ],
                  ...backups.map((backup: any, index: number) => [
                    {
                      text: dayjs(backup.endDate).format('HH:mm'),
                      alignment: 'center',
                    },
                    {
                      text: dayjs(backup.startDate).format('HH:mm'),
                      alignment: 'center',
                    },
                    {
                      text: rtl(backup.Prof?.name),
                      alignment: 'right',
                    },
                    {
                      text: rtl(backup.Prof?.speciality.name),
                      alignment: 'right',
                    },
                  ]),
                ],
              },
              style: 'table',
            },
            index === Object.entries(backupsData).length - 1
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
          marginRight: 90,
          marginBottom: 15,
          alignment: 'center',
          bold: true,
        },
        subtitle: {
          fontSize: 12,
          bold: true,
          alignment: 'left',
        },

        table: {
          font: 'Arial',
          marginTop: 10,
          alignment: 'right',
          fontSize: 11,
        },
        tableHeader: {
          fontSize: 12,
          bold: true,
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
    window.electron.ipcRenderer.sendMessage('fetch-all-backups');

    window.electron.ipcRenderer.on('fetched-all-backups', (res: any) => {
      console.log(res);
      if (res.error) return notification.error({ message: res.error });
      if (!!Object.keys(res?.backups).length) printPDF(res.backups);
      else {
        setNoData(true);
      }
    });
  }, []);

  return (
    <div>
      <div id="pdf-container" />
      {noData && (
        <Alert
          type="warning"
          message={<Typography.Text strong>لا توجد معطيات</Typography.Text>}
          showIcon
          description="قم ببرمجة الاسبوع المغلق أولاً, ثم بتعين حصص المراقبة"
        />
      )}
      {contextHolder}
    </div>
  );
};
