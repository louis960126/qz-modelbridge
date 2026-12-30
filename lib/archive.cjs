'use strict';

// Tiny, uncompressed ZIP writer. Only the fixed, internal starter kit names are accepted.
const {crc32} = require('node:zlib');
const {check} = require('./catalog.cjs');
function archive(files) {
  const local=[], central=[];
  let offset=0;
  for (const [key,value] of Object.entries(files)) {
    check(['ask.py','ask.mjs','README.md','question.txt','.gitignore'].includes(key),'file');
    const name=Buffer.from(key);
    const data=Buffer.from(value);
    const common=Buffer.alloc(26);
    common.writeUInt16LE(20);
    common.writeUInt16LE(0x800,2);
    common.writeUInt16LE(0x21,8);
    common.writeUInt32LE(crc32(data),10);
    common.writeUInt32LE(data.length,14);
    common.writeUInt32LE(data.length,18);
    common.writeUInt16LE(name.length,22);
    const start=Buffer.alloc(4);
    start.writeUInt32LE(0x04034b50);
    local.push(start,common,name,data);
    const header=Buffer.alloc(46);
    header.writeUInt32LE(0x02014b50);
    header.writeUInt16LE(20,4);
    common.copy(header,6);
    header.writeUInt32LE(offset,42);
    central.push(header,name);
    offset+=30+name.length+data.length;
  }
  const index=Buffer.concat(central);
  const end=Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(central.length/2,8);
  end.writeUInt16LE(central.length/2,10);
  end.writeUInt32LE(index.length,12);
  end.writeUInt32LE(offset,16);
  return Buffer.concat([...local,index,end]);
}
module.exports={archive};
