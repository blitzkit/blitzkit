// A minimal Python 2 pickle (protocol 2) reader for the game's cached and
// streamed data.
// It only builds plain data: the few globals the caches reference are mapped to
// JS equivalents below, and any other global is refused rather than executed.

enum Opcode {
  Proto = 0x80,
  Stop = 0x2e,
  Mark = 0x28,
  EmptyDict = 0x7d,
  EmptyList = 0x5d,
  EmptyTuple = 0x29,
  Dict = 0x64,
  List = 0x6c,
  Tuple = 0x74,
  Tuple1 = 0x85,
  Tuple2 = 0x86,
  Tuple3 = 0x87,
  Append = 0x61,
  Appends = 0x65,
  SetItem = 0x73,
  SetItems = 0x75,
  BinPut = 0x71,
  LongBinPut = 0x72,
  BinGet = 0x68,
  LongBinGet = 0x6a,
  ShortBinString = 0x55,
  BinString = 0x54,
  BinUnicode = 0x58,
  BinInt = 0x4a,
  BinInt1 = 0x4b,
  BinInt2 = 0x4d,
  Long1 = 0x8a,
  BinFloat = 0x47,
  None = 0x4e,
  NewTrue = 0x88,
  NewFalse = 0x89,
  Global = 0x63,
  Reduce = 0x52,
}

type PickleObject = Record<string, unknown>;
type PickleCallable = (args: unknown[]) => unknown;

const utf8 = new TextDecoder("utf-8", { fatal: true });

// Python 2 `str` is raw bytes. The game's are UTF-8 text, except for binary
// payloads, which stay bytes
function decodeStr(bytes: Uint8Array) {
  try {
    return utf8.decode(bytes);
  } catch {
    return bytes.slice();
  }
}

// JSON keys are strings; tuple and None keys exist, so they are serialized
function toKey(key: unknown) {
  if (typeof key === "string") return key;

  return JSON.stringify(key);
}

const globals = new Map<string, PickleCallable>([
  ["__builtin__ set", ([items]) => [...(items as unknown[])]],
  ["__builtin__ frozenset", ([items]) => [...(items as unknown[])]],
  [
    "operator getitem",
    ([container, key]) => (container as PickleObject)[toKey(key)],
  ],
]);

export function unpickle(data: Uint8Array) {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const stack: unknown[] = [];
  const marks: number[] = [];
  const memo = new Map<number, unknown>();
  let offset = 0;

  const popMark = () => stack.splice(marks.pop()!);
  const readBytes = (length: number) =>
    data.subarray(offset, (offset += length));
  const setItems = (object: PickleObject, items: unknown[]) => {
    for (let index = 0; index < items.length; index += 2) {
      object[toKey(items[index])] = items[index + 1];
    }
  };

  while (offset < data.length) {
    const opcode = data[offset++];

    switch (opcode) {
      case Opcode.Proto:
        offset++;

        continue;

      case Opcode.Stop:
        return stack.pop();

      case Opcode.Mark:
        marks.push(stack.length);

        continue;

      case Opcode.EmptyDict:
        stack.push({});

        continue;

      case Opcode.EmptyList:
      case Opcode.EmptyTuple:
        stack.push([]);

        continue;

      case Opcode.Dict: {
        const object: PickleObject = {};
        setItems(object, popMark());
        stack.push(object);

        continue;
      }

      case Opcode.List:
      case Opcode.Tuple:
        stack.push(popMark());

        continue;

      case Opcode.Tuple1:
        stack.push(stack.splice(-1));

        continue;

      case Opcode.Tuple2:
        stack.push(stack.splice(-2));

        continue;

      case Opcode.Tuple3:
        stack.push(stack.splice(-3));

        continue;

      case Opcode.Append: {
        const item = stack.pop();
        (stack.at(-1) as unknown[]).push(item);

        continue;
      }

      case Opcode.Appends: {
        const items = popMark();
        (stack.at(-1) as unknown[]).push(...items);

        continue;
      }

      case Opcode.SetItem: {
        const value = stack.pop();
        const key = stack.pop();
        (stack.at(-1) as PickleObject)[toKey(key)] = value;

        continue;
      }

      case Opcode.SetItems: {
        const items = popMark();
        setItems(stack.at(-1) as PickleObject, items);

        continue;
      }

      case Opcode.BinPut:
        memo.set(data[offset++], stack.at(-1));

        continue;

      case Opcode.LongBinPut:
        memo.set(view.getUint32(offset, true), stack.at(-1));
        offset += 4;

        continue;

      case Opcode.BinGet:
        stack.push(memo.get(data[offset++]));

        continue;

      case Opcode.LongBinGet:
        stack.push(memo.get(view.getUint32(offset, true)));
        offset += 4;

        continue;

      case Opcode.ShortBinString:
        stack.push(decodeStr(readBytes(data[offset++])));

        continue;

      case Opcode.BinString: {
        const length = view.getUint32(offset, true);
        offset += 4;
        stack.push(decodeStr(readBytes(length)));

        continue;
      }

      case Opcode.BinUnicode: {
        const length = view.getUint32(offset, true);
        offset += 4;
        stack.push(utf8.decode(readBytes(length)));

        continue;
      }

      case Opcode.BinInt:
        stack.push(view.getInt32(offset, true));
        offset += 4;

        continue;

      case Opcode.BinInt1:
        stack.push(data[offset++]);

        continue;

      case Opcode.BinInt2:
        stack.push(view.getUint16(offset, true));
        offset += 2;

        continue;

      case Opcode.Long1: {
        const bytes = readBytes(data[offset++]);
        let value = 0n;

        for (let index = bytes.length - 1; index >= 0; index--) {
          value = (value << 8n) | BigInt(bytes[index]);
        }

        if (bytes.length > 0 && bytes.at(-1)! & 0x80) {
          value -= 1n << BigInt(bytes.length * 8);
        }

        const number = Number(value);

        // Past 2 ** 53 a number drops digits, so ids and the like stay bigints
        stack.push(Number.isSafeInteger(number) ? number : value);

        continue;
      }

      case Opcode.BinFloat:
        stack.push(view.getFloat64(offset));
        offset += 8;

        continue;

      case Opcode.None:
        stack.push(null);

        continue;

      case Opcode.NewTrue:
        stack.push(true);

        continue;

      case Opcode.NewFalse:
        stack.push(false);

        continue;

      case Opcode.Global: {
        // module and name, each terminated by a newline
        const end = data.indexOf(0x0a, data.indexOf(0x0a, offset) + 1);
        const name = utf8.decode(readBytes(end - offset)).replace("\n", " ");
        offset++;
        const callable = globals.get(name);

        if (callable === undefined) {
          throw new Error(`Refusing pickle global ${name}`);
        }

        stack.push(callable);

        continue;
      }

      case Opcode.Reduce: {
        const args = stack.pop() as unknown[];
        const callable = stack.pop() as PickleCallable;
        stack.push(callable(args));

        continue;
      }
    }

    throw new Error(
      `Unsupported pickle opcode 0x${opcode.toString(16)} at ${offset - 1}`,
    );
  }

  throw new Error("Pickle ended without STOP");
}
