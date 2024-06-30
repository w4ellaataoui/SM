//         >{`من مدير(ة) معهد ${schoolData.name} ${schoolData.town} `}</Text>
//         <Text>{`:إلى السيد(ة) ${profData.name} `}</Text>

//         <Text style={{}}>
//           :{`وبعد، أتشرف باستدعائكـم لمراقبة الفروض التأليفية للأسبوع المغلق`}
//           {/* {`لـ${trimester}`} */}
//           {` لل${trimester} طبقا للرزنامة التالية`}
//         </Text>

//importing pdfmake to generate our PDF file
import pdfMake from 'pdfmake/build/pdfmake';
//importing the fonts whichever present inside vfs_fonts file
import pdfFonts from 'pdfmake/build/vfs_fonts';
//importing the encoded font file into our project
import { amiri, amiriBold, arial, arialBold } from './fonts';
import { Content, TDocumentDefinitions } from 'pdfmake/interfaces';
import { useEffect } from 'react';
import dayjs from 'dayjs';

//Making use of all the fonts defined
pdfMake.vfs = pdfFonts.pdfMake.vfs;
//Adding our own font into the vfs
window.pdfMake.vfs['Arial.ttf'] = arial;
window.pdfMake.vfs['Arial-Bold.ttf'] = arialBold;
window.pdfMake.vfs['Amiri.ttf'] = amiri;
window.pdfMake.vfs['Amiri-Bold.ttf'] = amiriBold;

export const ProfSummons = () => {
  const schoolData = window.electron.store.get('school');
  const trimester = window.electron.store.get('trimester');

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
    const rtl = (text: string) =>
      text
        .split(' ')
        .reverse()
        .join('  ')
        //fix parantheses glitch
        .replace('(', ')')
        .replace(')', '(');
    var docDefinition: TDocumentDefinitions = {
      info: { title: 'summons' },
      pageSize: 'A4',
      language: 'arabe',
      //Specifying content of our file
      content: profSummons
        .map((profData: any) => [
          {
            columns: [
              {
                style: 'header',
                stack: [
                  ' ',
                  rtl(
                    `السنة الدراسية: ${dayjs(schoolData.academicYear[1]).format('YYYY')}/${dayjs(schoolData.academicYear[0]).format('YYYY')}`,
                  ),
                ],
              },
              {
                alignment: 'center',
                style: 'header',
                width: 'auto',
                stack: [
                  rtl('وزارة التربية'),
                  rtl(`المندوبية الجهوية للتربية ب${schoolData.comission}`),
                  rtl(`معهد ${schoolData.name} ${schoolData.town}`),
                ],
              },
            ],
          },
          { text: rtl('إستدعاء لمراقبة الفروض التأليفية'), style: 'title' },
          {
            text: rtl(`من مدير)ة( معهد ${schoolData.name} ${schoolData.town}`),
            style: ['subtitle', 'bold'],
          },

          {
            stack: [rtl(`إلى السيد(ة) ${profData.name}:`)],
            style: 'subtitle',
          },

          {
            text: '',
            pageBreak: 'after',
          },
        ])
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
          decoration: 'underline',
          font: 'Amiri',
        },
        bold: {
          bold: true,
        },
      },
    };
    //Creating pdf with pdfmake and downloading it
    //
    const pdfDocGenerator = pdfMake.createPdf(docDefinition);
    pdfDocGenerator.getDataUrl((dataUrl) => {
      const targetElement = document.querySelector('#pdf-container');
      const iframe = document.createElement('iframe');
      iframe.src = dataUrl;
      targetElement?.appendChild(iframe);
    });
  }
  useEffect(() => {
    window.electron.ipcRenderer.sendMessage('fetch-prof-surveillance');
    window.electron.ipcRenderer.on('fetched-prof-surveillance', (res: any) => {
      console.log('sss', res);
      printPDF(res?.data);
    });
  }, []);
  // return <button onClick={printPDF}>printPDF</button>;
  return (
    <div>
      <div id="pdf-container" />
    </div>
  );
};
