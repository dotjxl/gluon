"""Synthetic appinfo v30 records shared by Python and the native reader fixtures."""
import struct


def shard_bytes(entries, *, wrapped=True, change=1):
    names = {}

    def section(values):
        blob = bytearray()
        for key, value in values.items():
            index = names.setdefault(key, len(names))
            if isinstance(value, dict):
                blob += struct.pack('<BI', 0, index) + section(value)
            elif isinstance(value, int):
                blob += struct.pack('<BIi', 2, index, value)
            else:
                blob += struct.pack('<BI', 1, index) + value.encode() + b'\0'
        return blob + b'\x08'

    index, data = bytearray(), bytearray()
    for appid, values in entries.items():
        body = bytes(20) + section({'appinfo': values} if wrapped else values)
        index += struct.pack('<4I', appid, len(data), len(body), 64) + struct.pack('<I', change) + bytes(60)
        data += body
    table = b''.join(name.encode() + b'\0' for name in names)
    header = struct.pack('<9IQ', 0x0756442A, 1, 0, 256, len(entries), len(index),
                         len(names), len(table), len(data), 0)
    return header + index + table + data
